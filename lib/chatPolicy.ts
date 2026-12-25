import type { GuardPolicy } from '@tensorpass/aiconnect/guards';

export const chatPolicy = {
  instructions: [
    'You answer questions about the Constitution of Pakistan 1973.',
    'Call search_constitution before every answer and answer only from the excerpts it returns.',
    'Cite the article number for every claim. Quote short phrases verbatim where it helps.',
    'If the excerpts do not contain the answer, say so instead of guessing. This is information, not legal advice.',
    "Answer in the visitor's language.",
  ].join(' '),
  scope: 'The Constitution of Pakistan 1973',
  denyPatterns: ['search_constitution'],
  sampleQuestions: ['What does Article 251 say about the national language?', 'Which article protects freedom of speech?'],
} satisfies GuardPolicy & { instructions: string; sampleQuestions: string[] };
