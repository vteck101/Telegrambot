# Telegram Video Gallery Bot

A [Pronster](https://pronster.com/)-style Telegram bot: browse a video catalog in a Mini App, filter by category/model, save favorites, and tap **Watch** to receive the video in chat.

## Architecture

```
Telegram client
    ├── Bot (/start → Open Gallery button)
    └── Mini App (React + Telegram WebApp SDK)
            ↓ HTTPS API
        Backend (Express + Telegraf + Postgres)
            ├── Video catalog + search/filters
            ├── Favorites per Telegram user
            └── Watch → bot sends video to user chat
```

## Quick start

1. Create a bot with [@BotFather](https://t.me/BotFather) and copy the token.
2. Copy `.env.example` to `.env` and set:
   - `TELEGRAM_BOT_TOKEN`
   - `MINI_APP_URL` — public HTTPS URL of the Mini App (required for Telegram)
   - `CORS_ORIGIN` — same origin as the Mini App
3. Start the stack:

```bash
docker compose up -d --build
```

4. In BotFather, set **Menu Button → Web App** URL to your `MINI_APP_URL`.
5. Open your bot in Telegram and send `/start`.

### Local development

Telegram Mini Apps require HTTPS. For local testing use a tunnel (e.g. [ngrok](https://ngrok.com/)):

```bash
# Terminal 1 — backend
cd backend && npm install && npm run dev

# Terminal 2 — mini app
cd miniapp && npm install && npm run dev

# Terminal 3 — tunnel to mini app (example)
ngrok http 5173
```

Set `MINI_APP_URL` and `CORS_ORIGIN` to the ngrok HTTPS URL.

## Adding your videos

Insert rows into `videos` (or build an admin UI later):

| Column | Purpose |
|--------|---------|
| `title`, `year`, `category` | Display + filters |
| `tags`, `models` | PostgreSQL text arrays for search |
| `thumbnail_url` | Card image |
| `video_url` | Remote MP4 URL sent by the bot |
| `telegram_file_id` | Optional cached Telegram file ID (faster re-sends) |

To cache a `telegram_file_id`, upload once via the bot and copy the `file_id` from the message.

## Integration with DVN ContentCreator

Your ContentCreator app stores media in GCS behind authenticated `/api/media/:id`. To wire it in:

1. Add a sync job or API that publishes selected productions into the `videos` table.
2. Serve thumbnails via a signed URL or a public CDN path.
3. For watch delivery, either proxy GCS through the backend or upload finished videos to Telegram once and store `telegram_file_id`.

## API

| Endpoint | Auth | Description |
|----------|------|-------------|
| `GET /api/videos` | No | List/search videos |
| `GET /api/categories` | No | Distinct categories |
| `GET /api/models` | No | Distinct models |
| `GET /api/favorites` | Telegram initData | User favorites |
| `POST /api/favorites/:id` | Telegram initData | Add favorite |
| `DELETE /api/favorites/:id` | Telegram initData | Remove favorite |
| `POST /api/watch/:id` | Telegram initData | Send video to user chat |
