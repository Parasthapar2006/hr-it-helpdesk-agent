import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { answer, makeGraph } from './agent.mjs';
import { seed } from './retrieval.mjs';
const live = Boolean(process.env.DATABASE_URL);
let pool, mcp, graph;
if (live) {
  const {default:pg} = await import('pg');
  const {connectMcp} = await import('./mcp-client.mjs');
  pool = new pg.Pool({connectionString:process.env.DATABASE_URL});
  await seed(pool);
  mcp = await connectMcp();
  graph = await makeGraph({pool,mcp});
}
const page = await readFile(new URL('./index.html',import.meta.url));
const server = http.createServer(async (req,res)=>{
  try {
    if (req.method==='GET' && req.url==='/') {
      res.writeHead(200,{'content-type':'text/html; charset=utf-8'}); res.end(page); return;
    }
    if (req.method==='POST' && req.url==='/ask') {
      let body='';
      for await (const chunk of req) { body+=chunk; if(body.length>10000) throw new Error('Request too large'); }
      const {question} = JSON.parse(body);
      if(typeof question!=='string' || !question.trim()) throw new Error('Question required');
      const result = graph ? (await graph.invoke({question})).result : await answer(question);
      res.writeHead(200,{'content-type':'application/json'}); res.end(JSON.stringify(result)); return;
    }
    res.writeHead(404); res.end();
  } catch (e) {
    console.error(e.message); res.writeHead(400,{'content-type':'application/json'}); res.end(JSON.stringify({error:'Unable to process request'}));
  }
});
server.listen(Number(process.env.PORT || 3000),'127.0.0.1',()=>console.log('Helpdesk at http://localhost:'+(process.env.PORT || 3000)+(live?' (Postgres + MCP)':' (local demo)')));
async function close() { server.close(); await mcp?.close(); await pool?.end(); }
process.on('SIGINT',()=>close().then(()=>process.exit()));
process.on('SIGTERM',()=>close().then(()=>process.exit()));
