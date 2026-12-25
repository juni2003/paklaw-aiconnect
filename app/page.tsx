import { CORPUS } from '../lib/constitution.ts';
import { BookChat } from './BookChat.tsx';

export default function Home() {
  return (
    <main>
      <h1>PakLaw — Ask the Constitution</h1>
      <p>
        Ask a question about the Constitution of Pakistan 1973. The assistant searches {CORPUS.chunks} verbatim
        chunks across {CORPUS.articles} articles through an MCP tool, and answers on your own AI account through
        TensorPass AI Connect — this site holds no provider key and pays nothing per answer. Every claim cites its
        article. Information only, not legal advice.
      </p>
      <BookChat />
      <p>
        Built by <a href="https://junaid-portfolio-ruby.vercel.app/">Junaid Mohi Ud Din</a> · Corpus and evals:{' '}
        <a href="https://github.com/juni2003/paklaw-rag">PakLaw RAG</a> (96% hit-rate@5, 96% correctness on a
        25-question eval).
      </p>
    </main>
  );
}
