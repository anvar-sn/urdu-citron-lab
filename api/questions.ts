import { generateQuestionBatch, type CodeLang } from '../src/data/questionEngine.js';

type VercelReq = {
  query?: Record<string, string | string[] | undefined>;
};

type VercelRes = {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
};

export default function handler(req: VercelReq, res: VercelRes) {
  const rawLang = String(req.query?.lang || 'mixed').toLowerCase();
  const validLangs: CodeLang[] = ['python', 'javascript', 'cpp', 'java', 'sql', 'mixed'];
  const codeLang: CodeLang = validLangs.includes(rawLang as CodeLang) ? (rawLang as CodeLang) : 'mixed';
  const tier = Math.max(1, Math.min(5, Number(req.query?.tier) || 2));
  const count = Math.max(1, Math.min(25, Number(req.query?.count) || 10));
  res.status(200).json({ lang: codeLang, tier, questions: generateQuestionBatch(codeLang, tier, count) });
}
