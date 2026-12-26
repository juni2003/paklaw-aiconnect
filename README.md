# PakLaw × AI Connect — Ask the Constitution

Ask questions about the **Constitution of Pakistan 1973** and get answers grounded in the verbatim constitutional text, with article citations — answered on **your own AI account** through [TensorPass AI Connect](https://github.com/tensorpass/aiconnect). This site holds no provider key and pays nothing per answer.

Built by [Junaid Mohi Ud Din](https://junaid-portfolio-ruby.vercel.app/) · [GitHub](https://github.com/juni2003)


## Why this is not another PDF chatbot

- **Real corpus, not a toy sample:** 846 verbatim chunks across 308 articles, from [PakLaw RAG](https://github.com/juni2003/paklaw-rag), whose dense-retrieval version measures **96% hit-rate@5 and 96% correctness** on a 25-question eval.
- **Retrieval is a tool, not a prompt trick:** the chat calls a read-only MCP tool, `search_constitution`, served by this app at `/api/mcp`. It runs BM25 over the corpus, returns one hit per article (article number, title, verbatim excerpt, source URL), and exact "Article 251"-style questions win outright.
- **Grounded or silent:** the chat policy tells the model to answer only from returned excerpts, cite the article for every claim, and say so when the excerpts do not contain the answer. Tool results are guard-checked server-side before they leave.
- **Zero inference cost to the site:** AI Connect runs each answer on the visitor's ChatGPT/Claude/Gemini/OpenRouter account. No API key in the repo, no per-answer bill.
- **Tested retrieval:** unit tests assert known questions retrieve the right articles (251 national language, 2 State religion, 8 fundamental rights, 9 security of person, 19 freedom of speech), plus MCP route tests for tool listing, grounded calls, rate limiting, and body caps.

## Run

```bash
npm install
npm test
npm run build
npm start
```

Open http://localhost:3000 and ask: "What does Article 251 say about the national language?" or "Which article protects freedom of speech?"

## Site key

Without a site key the panel still answers through AI Wallet or OpenRouter sign-in, and the console warns the key is missing. To add one:

```bash
npx @tensorpass/aiconnect site-key your-domain.example
```

Put it in `.env.local` as `NEXT_PUBLIC_TENSORPASS_SITE_KEY=tpk_...` and rebuild.

## Design notes

- BM25 instead of embeddings here is deliberate: the corpus is small, legal text is keyword-dense, and it keeps this demo dependency-light and instant. The production PakLaw RAG uses FAISS + sentence-transformers where semantic recall matters more.
- One hit per article keeps the model's context diverse instead of five chunks of the same article.
- The MCP route is stateless, rate-limited per visitor address, body-capped, and checks every tool result against the shared guard policy before responding.

Adapted from TensorPass's Next.js example (Apache-2.0). Information only, not legal advice.
