import { configureBotMenu, handleTelegramUpdate, type TelegramUpdate } from '../../server/bot.js';

type VercelReq = {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
};

type VercelRes = {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  const token = process.env.TELEGRAM_BOT_TOKEN || '';
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || '');
  const inferredUrl = host ? `https://${host}` : '';
  const webappUrl = (process.env.WEBAPP_URL || inferredUrl).trim();

  // One-click webhook + permanent Menu Button installer: GET /api/telegram/webhook?setup=1
  if (req.method === 'GET') {
    if (req.query?.setup === '1' && token && inferredUrl) {
      const hookUrl = `${inferredUrl}/api/telegram/webhook`;
      const hookRes = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: hookUrl }),
      }).then(r => r.json());
      await configureBotMenu(token, webappUrl);
      res.status(200).json({ ok: true, webhook: hookUrl, webappUrl, telegram: hookRes });
      return;
    }
    res.status(200).json({ ok: true, botConfigured: Boolean(token), webappUrl });
    return;
  }

  if (req.method === 'POST') {
    try {
      const update = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as TelegramUpdate;
      await handleTelegramUpdate(update, { token, webappUrl, pool: null });
    } catch (err) {
      console.error('Vercel Telegram webhook error:', err);
    }
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
