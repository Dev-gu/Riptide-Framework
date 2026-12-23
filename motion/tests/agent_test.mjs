// Talks to the app's agent server the way an agent does, without a window open. Build the program first (sh program/build.sh).
//   node tests/agent_test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-')), exe = path.join(root, 'out/riptide-motion-dev');
if (!fs.existsSync(exe)) { console.error('Build it first: sh program/build.sh'); process.exit(2); }
const app = spawn(exe, ['--data', dir, '--web', path.join(root, 'web')], { stdio: ['ignore', 'pipe', 'inherit'] });
const url = await new Promise(r => app.stdout.once('data', d => r(String(d).trim())));
const NEW = '2026-07-28', meta = { 'io.modelcontextprotocol/protocolVersion': NEW };
const rpc = (method, params, id = 1) => ({ jsonrpc: '2.0', id, method, params });
const send = async (body, headers = {}, method = 'POST') => { const r = await fetch(url + 'mcp', { method, headers: { 'content-type': 'application/json', ...headers }, ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }); const text = await r.text(); let json; try { json = JSON.parse(text); } catch { } return { status: r.status, json }; };
const head = (method, name) => ({ 'MCP-Protocol-Version': NEW, 'Mcp-Method': method, ...(name ? { 'Mcp-Name': name } : {}) });
const tool = async (name, args) => (await send(rpc('tools/call', { name, arguments: args, _meta: meta }), head('tools/call', name))).json?.result;
let bad = 0;
const is = (what, ok, got) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'BAD '} ${what}${ok ? '' : ': ' + JSON.stringify(got)?.slice(0, 300)}`); };
try {
  let r = await send(rpc('server/discover', { _meta: meta }), head('server/discover')); is('discover', r.status === 200 && r.json.result, r);
  r = await send(rpc('tools/list', { _meta: meta }), head('tools/list')); is('lists its tools', r.json?.result?.tools?.length >= 15, r);
  r = await send(rpc('tools/list', { _meta: meta }), head('tools/call')); is('refuses a header that says something else', r.status === 400 && r.json.error.code === -32020, r);
  r = await send(rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } })); is('older clients can start too', r.json?.result?.protocolVersion === '2025-06-18', r);
  r = await send({ jsonrpc: '2.0', method: 'notifications/initialized' }); is('notification', r.status === 202, r);
  r = await send(rpc('ping', {}), { Origin: 'https://example.com' }); is('refuses other websites', r.status === 403, r);
  r = await send('a=1', { 'content-type': 'text/plain' }); is('refuses anything but JSON', r.status === 415, r);
  r = await send('{oops'); is('bad JSON', r.json?.error?.code === -32700, r);
  const clip = { id: 'test-squat', name: 'Squat', length: 1.6, keys: [{ t: 0, pose: { bend: 0 }, hips: [0, 1, 0] }, { t: 0.8, pose: { bend: 24 }, hips: [0, 0.62, -0.05] }, { t: 1.6, pose: { bend: 0 }, hips: [0, 1, 0] }] };
  let t = await tool('clip_format', {}); is('tells how a move is written', t?.content[0].text.includes('keys'), t);
  const page = await tool('motion_status', {}); is('says that no window is open', page && /window|open/i.test(page.content[0].text), page);
  for (const id of ['../notes', 'A B', '', 'x'.repeat(41), 'con']) { t = await tool('save_clip', { clip: { ...clip, id } }); is(`refuses the id "${id.slice(0, 12)}"`, !t || t.isError, t); }
  is('nothing was written outside its folder', fs.readdirSync(dir).every(f => ['clips', 'notes.json', 'address.txt', 'builds'].includes(f)), fs.readdirSync(dir));
} finally { app.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(bad ? 1 : 0);
