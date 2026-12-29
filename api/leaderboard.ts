import { getRealLeaderboardData } from '../server/playerStore.js';

type VercelReq = {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
};

type VercelRes = {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
  setHeader?: (key: string, val: string) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'public, s-maxage=5, stale-while-revalidate=15');
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }
  const limit = Number(Array.isArray(req.query?.limit) ? req.query?.limit[0] : req.query?.limit) || 20;
  const data = await getRealLeaderboardData(limit);
  res.status(200).json(data);
}
