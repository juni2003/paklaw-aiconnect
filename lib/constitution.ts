// BM25 retrieval over the verbatim chunks of the Constitution of Pakistan 1973
// (846 chunks, 308 articles, from PakLaw RAG). No embeddings and no server-side
// LLM: the visitor's own AI account does the answering through AI Connect,
// and this tool only grounds it in the actual constitutional text.
import chunks from '../data/chunks.json' with { type: 'json' };

export interface Chunk { text: string; article: string; title: string; source_url: string; chunk_index: number; }
export interface Hit { article: string; title: string; excerpt: string; source_url: string; score: number; }

const STOP = new Set('the a an and or of to in is are shall be by for with as at on from that this it its under any no not'.split(' '));
const tokenize = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

const DOCS = (chunks as Chunk[]).map((c) => ({ chunk: c, terms: tokenize(`${c.title} ${c.text}`) }));
const DF = new Map<string, number>();
for (const d of DOCS) for (const t of new Set(d.terms)) DF.set(t, (DF.get(t) ?? 0) + 1);
const AVG_LEN = DOCS.reduce((a, d) => a + d.terms.length, 0) / DOCS.length;
const K1 = 1.5; const B = 0.75;

export function searchConstitution(query: string, limit = 5): Hit[] {
  const q = [...new Set(tokenize(query))];
  if (!q.length) return [];
  const scored = DOCS.map(({ chunk, terms }) => {
    const tf = new Map<string, number>();
    for (const t of terms) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const term of q) {
      const f = tf.get(term) ?? 0;
      if (!f) continue;
      const idf = Math.log(1 + (DOCS.length - (DF.get(term) ?? 0) + 0.5) / ((DF.get(term) ?? 0) + 0.5));
      score += idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * terms.length) / AVG_LEN)));
    }
    // Exact article-number questions ("article 251") should win outright.
    const m = query.toLowerCase().match(/article\s+(\d+[a-z]?)/);
    if (m && chunk.article.toLowerCase() === m[1]) score += 100;
    return { chunk, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  // One hit per article keeps the context diverse instead of five chunks of one article.
  const seen = new Set<string>(); const hits: Hit[] = [];
  for (const { chunk, score } of scored) {
    if (seen.has(chunk.article)) continue;
    seen.add(chunk.article);
    hits.push({ article: chunk.article, title: chunk.title, excerpt: chunk.text.slice(0, 900), source_url: chunk.source_url, score: Number(score.toFixed(3)) });
    if (hits.length >= Math.min(Math.max(limit, 1), 8)) break;
  }
  return hits;
}
export const CORPUS = { chunks: DOCS.length, articles: new Set(DOCS.map((d) => d.chunk.article)).size };
