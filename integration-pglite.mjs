import { PGlite } from '@electric-sql/pglite';
import { vector } from '@electric-sql/pglite-pgvector';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import pg from 'pg';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { seed } from './retrieval.mjs';
import { connectMcp } from './mcp-client.mjs';
import { makeGraph } from './agent.mjs';

const db = new PGlite({ extensions: { vector } });
const socket = new PGLiteSocketServer({ db, host:'127.0.0.1', port:55432, maxConnections:10 });
let pool, mcp;
try {
  await db.exec(await readFile(new URL('./db/init.sql',import.meta.url),'utf8'));
  await socket.start();
  process.env.DATABASE_URL = 'postgresql://helpdesk:helpdesk@127.0.0.1:55432/helpdesk';
  pool = new pg.Pool({connectionString:process.env.DATABASE_URL,max:1,idleTimeoutMillis:100});
  await seed(pool);
  mcp = await connectMcp();
  const graph = await makeGraph({pool,mcp});
  const policy = (await graph.invoke({question:'What is the remote work policy?'})).result;
  assert.ok(policy.sources[0].includes('HR-03'));
  const balance = (await graph.invoke({question:'How many leave days does E102 have left?'})).result;
  assert.ok(balance.answer.includes('8 leave days'));
  const ticket = (await graph.invoke({question:'Create a ticket for E102: laptop replacement'})).result;
  assert.ok(ticket.answer.includes('created'));
  const rows = await pool.query('SELECT count(*)::int AS count FROM tickets');
  assert.equal(rows.rows[0].count,1);
  console.log('PASS: vector retrieval, LangGraph, MCP leave lookup and persisted ticket via PGlite');
} finally {
  await mcp?.close();
  await pool?.end();
  await socket.stop();
  await db.close();
}
