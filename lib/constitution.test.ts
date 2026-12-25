import assert from 'node:assert/strict';
import test from 'node:test';
import { CORPUS, searchConstitution } from './constitution.ts';

test('corpus covers the full constitution', () => {
  assert.equal(CORPUS.chunks, 846);
  assert.ok(CORPUS.articles >= 300);
});
test('known questions retrieve the right articles', () => {
  assert.equal(searchConstitution('What does Article 251 say about the national language?')[0].article, '251');
  assert.ok(searchConstitution('Islam shall be the State religion').some((h) => h.article === '2'));
  assert.ok(searchConstitution('fundamental rights laws inconsistent void').some((h) => h.article === '8'));
  assert.ok(searchConstitution('security of person no person shall be deprived of life').some((h) => h.article === '9'));
});
test('hits are one per article and carry verbatim excerpts with sources', () => {
  const hits = searchConstitution('freedom of speech expression press', 5);
  assert.equal(new Set(hits.map((h) => h.article)).size, hits.length);
  assert.ok(hits.every((h) => h.excerpt.length > 20 && h.source_url.startsWith('https://')));
});
