import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
export const policies = JSON.parse(await readFile(new URL('./policies.json', import.meta.url)));
const stop = new Set('a an the is are do i my to for of how many can what does on in and with have has left'.split(' '));
export function embed(text) {
  const v = Array(1024).fill(0);
  for (const word of text.toLowerCase().match(/[a-z0-9]+/g) || []) {
    if (stop.has(word)) continue;
    const n = createHash('sha256').update(word).digest().readUInt32LE(0) % 1024;
    v[n]++;
  }
  const norm = Math.hypot(...v) || 1;
  return v.map(x => x / norm);
}
export function vectorText(v) { return '[' + v.join(',') + ']'; }
function policyVector(p) { return embed((p.title+' ').repeat(3)+p.body); }
export async function seed(pool) {
  for (const p of policies) {
    await pool.query('INSERT INTO policy_chunks(id,title,body,embedding) VALUES ($1,$2,$3,$4::vector) ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,body=EXCLUDED.body,embedding=EXCLUDED.embedding',
      [p.id,p.title,p.body,vectorText(policyVector(p))]);
  }
}
export async function retrieve(question, pool) {
  const q = embed(question);
  let rows;
  if (pool) {
    const r = await pool.query('SELECT id,title,body,1-(embedding <=> $1::vector) AS score FROM policy_chunks ORDER BY embedding <=> $1::vector LIMIT 6',[vectorText(q)]);
    rows = r.rows;
  } else {
    rows = policies.map(p => ({...p,score:policyVector(p).reduce((s,x,i)=>s+x*q[i],0)}));
  }
  const words = new Set(question.toLowerCase().match(/[a-z0-9]+/g) || []);
  const rank = p => p.score + 0.35 * (p.title.toLowerCase().match(/[a-z0-9]+/g) || []).filter(w=>words.has(w)).length;
  return rows.sort((a,b)=>rank(b)-rank(a)).slice(0,2).filter(p=>p.score >= 0.13);
}
