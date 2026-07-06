import { Telegraf, Markup } from 'telegraf';

let bot;

export function getBot() {
  return bot;
}

export async function startBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.warn('TELEGRAM_BOT_TOKEN not set — bot disabled');
    return null;
  }

  bot = new Telegraf(token);
  const miniAppUrl = process.env.MINI_APP_URL;

  bot.start(async (ctx) => {
    const keyboard = miniAppUrl
      ? Markup.keyboard([
          Markup.button.webApp('Open Gallery', miniAppUrl),
        ]).resize()
      : undefined;

    await ctx.reply(
      'Welcome to your personal video gallery.\n\n' +
        'Tap *Open Gallery* to browse, search, save favorites, and watch videos.',
      {
        parse_mode: 'Markdown',
        ...(keyboard ? { reply_markup: keyboard.reply_markup } : {}),
      }
    );
  });

  bot.command('gallery', async (ctx) => {
    if (!miniAppUrl) {
      await ctx.reply('Mini App URL is not configured yet.');
      return;
    }

    await ctx.reply('Open the gallery:', Markup.inlineKeyboard([
      Markup.button.webApp('Open Gallery', miniAppUrl),
    ]));
  });

  bot.catch((err) => {
    console.error('Bot error:', err);
  });

  await bot.launch();
  console.log('Telegram bot started');

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));

  return bot;
}

export async function sendVideoToUser(userId, video) {
  if (!bot) throw new Error('Bot not started');

  const caption = [video.title, video.year ? `(${video.year})` : '']
    .filter(Boolean)
    .join(' ');

  if (video.telegram_file_id) {
    return bot.telegram.sendVideo(userId, video.telegram_file_id, { caption });
  }

  if (video.video_url) {
    return bot.telegram.sendVideo(userId, video.video_url, { caption });
  }

  throw new Error('Video has no delivery source');
}
