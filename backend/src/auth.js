import crypto from 'crypto';

function parseInitData(initData) {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  return { params, hash, dataCheckString };
}

export function validateTelegramInitData(initData, botToken) {
  if (!initData || !botToken) return null;

  const { params, hash, dataCheckString } = parseInitData(initData);
  if (!hash) return null;

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();

  const calculatedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  if (calculatedHash !== hash) return null;

  const authDate = Number(params.get('auth_date') || 0);
  const maxAgeSeconds = 60 * 60 * 24;
  if (Date.now() / 1000 - authDate > maxAgeSeconds) return null;

  const userRaw = params.get('user');
  if (!userRaw) return null;

  try {
    return JSON.parse(userRaw);
  } catch {
    return null;
  }
}

export function requireTelegramUser(req, res, next) {
  const initData =
    req.headers['x-telegram-init-data'] ||
    req.headers['X-Telegram-Init-Data'];

  const user = validateTelegramInitData(initData, process.env.TELEGRAM_BOT_TOKEN);
  if (!user?.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  req.telegramUser = user;
  next();
}
