import { handleAdminResetPlayers, handlePlayerGet, handlePlayerPost } from '../server/playerStore.js';

type VercelReq = {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: Record<string, unknown> | string;
};

type VercelRes = {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
  setHeader?: (key: string, val: string) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const rawTgId = Array.isArray(req.query?.tgId) ? req.query?.tgId[0] : req.query?.tgId;
    const out = await handlePlayerGet(rawTgId);
    res.status(out.status).json(out.body);
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  let body: Record<string, unknown> = {};
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      body = {};
    }
  } else if (req.body && typeof req.body === 'object') {
    body = req.body;
  }

  if (body.action === 'admin_reset_all') {
    const out = await handleAdminResetPlayers(body.tgId);
    res.status(out.status).json(out.body);
    return;
  }

  const out = await handlePlayerPost(body);
  res.status(out.status).json(out.body);
}
