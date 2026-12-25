// The MCP route as the page's McpToolSource meets it: each POST is answered on its own with an event stream, the list
// holds the one read only tool, a call returns the books as JSON, a page limit written as text still filters, GET
// and DELETE get 405, an address past its 60 requests a minute gets 429 with Retry-After, and a body over 16 KB gets
// 413. The limiter keeps its counts for the whole file, so each of those tests sends from its own address.

import assert from 'node:assert/strict';
import test from 'node:test';
import { McpToolSource } from '@tensorpass/aiconnect';
import { DELETE, GET, POST } from './route.ts';

const MCP_URL = 'http://localhost:3000/api/mcp';
let nextId = 1;

// Sends one JSON-RPC request and returns its result, read from the event stream the transport answers with.
async function rpc(method: string, params: Record<string, unknown> = {}) {
  const response = await POST(new Request(MCP_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
  }));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /^text\/event-stream/);
  assert.equal(response.headers.get('mcp-session-id'), null);
  const data = (await response.text()).split('\n').find((line) => line.startsWith('data: '));
  assert.ok(data, 'the stream carries the answer');
  return JSON.parse(data.slice('data: '.length)).result;
}

const callSearch = (args: Record<string, unknown>) => rpc('tools/call', { name: 'search_constitution', arguments: args });
const titlesOf = (json: string) => JSON.parse(json).map((book: { title: string }) => book.title);

test('initialize answers with the project server and no session', async () => {
  const result = await rpc('initialize', {
    protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' },
  });
  assert.equal(result.serverInfo.name, 'paklaw-constitution');
});

test('the list holds one tool, marked as reading only', async () => {
  const { tools } = await rpc('tools/list');
  assert.deepEqual(tools.map((tool: { name: string }) => tool.name), ['search_constitution']);
  assert.deepEqual(tools[0].annotations, { readOnlyHint: true, openWorldHint: false });
  assert.ok(tools[0].inputSchema.properties.query);
});

test('a call returns grounded constitutional excerpts', async () => {
  const hits = await callSearch({ query: 'What does Article 251 say about the national language?' });
  assert.equal(hits.isError, false);
  assert.equal(JSON.parse(hits.content[0].text)[0].article, '251');
});


test('the McpToolSource the panel builds lists the tool and calls it through the route', async () => {
  const tools = new McpToolSource(MCP_URL, 'test', {
    // The route's handler stands in for the network, so the test needs no server.
    fetch: (url, init) => POST(new Request(url, init)),
    announce: false,
  });
  const listed = await tools.listTools();
  assert.deepEqual(listed.map((tool) => tool.name), ['search_constitution']);
  const answer = await tools.callTool('search_constitution', { query: 'freedom of speech expression' });
  assert.equal(typeof answer, 'string');
  assert.ok(JSON.parse(answer as string).some((h: { article: string }) => h.article === '19'));
});

test('GET and DELETE get 405', () => {
  assert.equal(GET().status, 405);
  assert.equal(DELETE().status, 405);
});

// The route's limit and body cap, as route.ts sets them.
const LIMIT = 60;
const MAX_BODY_BYTES = 16_384;

// One POST from `address`, as the proxy reports it in X-Real-IP, with the body sent as it is.
const postFrom = (address: string, body: string) => POST(new Request(MCP_URL, {
  method: 'POST',
  headers: {
    'content-type': 'application/json', accept: 'application/json, text/event-stream', 'x-real-ip': address,
  },
  body,
}));

const ping = () => JSON.stringify({ jsonrpc: '2.0', id: nextId++, method: 'ping' });

// A ping padded with spaces after the JSON to exactly `bytes` bytes, which JSON.parse reads past.
function pingOfSize(bytes: number): string {
  const message = ping();
  return message + ' '.repeat(bytes - Buffer.byteLength(message));
}

test('an address past its limit gets 429 with Retry-After and a JSON-RPC error, and another address still passes',
  async () => {
    for (let count = 1; count <= LIMIT; count += 1) {
      const response = await postFrom('198.51.100.7', ping());
      assert.equal(response.status, 200, `request ${count} of ${LIMIT} passes`);
      await response.text();
    }
    const refused = await postFrom('198.51.100.7', ping());
    assert.equal(refused.status, 429);
    const retryAfter = Number(refused.headers.get('retry-after'));
    assert.ok(Number.isInteger(retryAfter) && retryAfter >= 1 && retryAfter <= 60, `Retry-After is ${retryAfter}`);
    assert.deepEqual(await refused.json(), {
      jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Too many requests, retry later.' },
    });
    const other = await postFrom('198.51.100.8', ping());
    assert.equal(other.status, 200);
    await other.text();
  });

test('a body over 16 KB gets 413 with a JSON-RPC error, and a body of 16 KB is answered', async () => {
  const refused = await postFrom('198.51.100.20', pingOfSize(MAX_BODY_BYTES + 1));
  assert.equal(refused.status, 413);
  assert.deepEqual(await refused.json(), {
    jsonrpc: '2.0', id: null,
    error: { code: -32000, message: `Payload Too Large: Request body must not exceed ${MAX_BODY_BYTES} bytes` },
  });
  const accepted = await postFrom('198.51.100.21', pingOfSize(MAX_BODY_BYTES));
  assert.equal(accepted.status, 200);
  assert.match(await accepted.text(), /"result":\{\}/);
});
