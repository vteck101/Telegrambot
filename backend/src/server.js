import express from 'express';
import cors from 'cors';
import { query } from './db.js';
import { requireTelegramUser } from './auth.js';
import { sendVideoToUser } from './bot.js';

function buildVideoFilters(queryParams) {
  const conditions = [];
  const values = [];
  let index = 1;

  const { search, category, model, year, featured } = queryParams;

  if (search) {
    conditions.push(
      `(title ILIKE $${index} OR EXISTS (
        SELECT 1 FROM unnest(tags) t WHERE t ILIKE $${index}
      ) OR EXISTS (
        SELECT 1 FROM unnest(models) m WHERE m ILIKE $${index}
      ))`
    );
    values.push(`%${search}%`);
    index += 1;
  }

  if (category) {
    conditions.push(`category = $${index}`);
    values.push(category);
    index += 1;
  }

  if (model) {
    conditions.push(`$${index} = ANY(models)`);
    values.push(model);
    index += 1;
  }

  if (year) {
    conditions.push(`year = $${index}`);
    values.push(Number(year));
    index += 1;
  }

  if (featured === 'true') {
    conditions.push('featured = true');
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, values, nextIndex: index };
}

export function createServer() {
  const app = express();
  const corsOrigin = process.env.CORS_ORIGIN || '*';

  app.use(cors({ origin: corsOrigin, credentials: true }));
  app.use(express.json());

  app.get('/api/health', async (_req, res) => {
    try {
      await query('SELECT 1');
      res.json({ status: 'ok', bot: Boolean(process.env.TELEGRAM_BOT_TOKEN) });
    } catch (err) {
      res.status(500).json({ status: 'error', message: err.message });
    }
  });

  app.get('/api/videos', async (req, res) => {
    try {
      const limit = Math.min(Number(req.query.limit) || 20, 50);
      const offset = Number(req.query.offset) || 0;
      const { where, values, nextIndex } = buildVideoFilters(req.query);

      const result = await query(
        `SELECT id, title, year, thumbnail_url, tags, models, category, featured, created_at
         FROM videos
         ${where}
         ORDER BY featured DESC, created_at DESC
         LIMIT $${nextIndex} OFFSET $${nextIndex + 1}`,
        [...values, limit, offset]
      );

      res.json({ items: result.rows, limit, offset });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/videos/:id', async (req, res) => {
    try {
      const result = await query(
        `SELECT id, title, year, thumbnail_url, tags, models, category, featured, created_at
         FROM videos WHERE id = $1`,
        [req.params.id]
      );

      if (!result.rows[0]) {
        return res.status(404).json({ error: 'Video not found' });
      }

      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/categories', async (_req, res) => {
    try {
      const result = await query(
        `SELECT DISTINCT category FROM videos WHERE category IS NOT NULL ORDER BY category`
      );
      res.json(result.rows.map((row) => row.category));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/models', async (_req, res) => {
    try {
      const result = await query(
        `SELECT DISTINCT unnest(models) AS model FROM videos ORDER BY model`
      );
      res.json(result.rows.map((row) => row.model));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/favorites', requireTelegramUser, async (req, res) => {
    try {
      const result = await query(
        `SELECT v.id, v.title, v.year, v.thumbnail_url, v.tags, v.models, v.category, v.featured, v.created_at
         FROM favorites f
         JOIN videos v ON v.id = f.video_id
         WHERE f.user_id = $1
         ORDER BY f.created_at DESC`,
        [req.telegramUser.id]
      );
      res.json({ items: result.rows });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/favorites/:videoId', requireTelegramUser, async (req, res) => {
    try {
      await query(
        `INSERT INTO favorites (user_id, video_id)
         VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [req.telegramUser.id, req.params.videoId]
      );
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/favorites/:videoId', requireTelegramUser, async (req, res) => {
    try {
      await query(
        `DELETE FROM favorites WHERE user_id = $1 AND video_id = $2`,
        [req.telegramUser.id, req.params.videoId]
      );
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/watch/:videoId', requireTelegramUser, async (req, res) => {
    try {
      const result = await query(
        `SELECT id, title, year, video_url, telegram_file_id FROM videos WHERE id = $1`,
        [req.params.videoId]
      );

      const video = result.rows[0];
      if (!video) {
        return res.status(404).json({ error: 'Video not found' });
      }

      await sendVideoToUser(req.telegramUser.id, video);
      res.json({ ok: true, message: 'Video sent to your chat' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return app;
}
