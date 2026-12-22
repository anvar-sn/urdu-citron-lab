import { handleDuelGet, handleDuelPost } from '../server/duelStore.js';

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
    const roomCode = Array.isArray(req.query?.room) ? req.query?.room[0] : req.query?.room;
    const lite = String(req.query?.lite || '') === '1';
    const out = await handleDuelGet(roomCode, lite);
    res.status(out.status).json(out.body);
    return;
  }

  if (req.method === 'POST') {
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
    const out = await handleDuelPost(body);
    res.status(out.status).json(out.body);
    return;
  }

  res.status(405).json({ error: 'Method Not Allowed' });
}
