import { handleShopGet, handleShopPost } from '../server/shopStore.js';

type VercelReq = {
  method?: string;
  body?: Record<string, unknown> | string;
};

type VercelRes = {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
  setHeader?: (key: string, val: string) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method === 'GET') {
    res.setHeader?.('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=60');
    const out = await handleShopGet();
    res.status(out.status).json(out.body);
    return;
  }

  res.setHeader?.('Cache-Control', 'no-store');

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
    const out = await handleShopPost(body);
    res.status(out.status).json(out.body);
    return;
  }

  res.status(405).json({ error: 'Method Not Allowed' });
}
