import { retrieve } from './retrieval.mjs';
import { checkInput, redact, UNKNOWN } from './guardrails.mjs';
export const employees = { E101:12, E102:8, E103:15 };
export function route(question) {
  if (/\b(create|open|raise)\b.*\bticket\b/i.test(question)) return 'ticket';
  if (/\bE\d{3}\b/i.test(question) && /\b(leave|balance|days)\b/i.test(question)) return 'balance';
  return 'policy';
}
export async function answer(input, deps = {}) {
  const {question, refusal} = checkInput(input);
  const result = refusal ? {answer:refusal,sources:[]} : await handle(question, deps);
  return {...result, answer:redact(result.answer), question};
}
async function handle(question, {pool, mcp}) {
  const kind = route(question);
  if (kind === 'balance') {
    const id = question.match(/\bE\d{3}\b/i)[0].toUpperCase();
    const row = mcp ? await mcp.call('leave_balance',{employee_id:id}) :
      (id in employees ? {employee_id:id,leave_days:employees[id]} : null);
    return row ? {answer:row.employee_id+' has '+row.leave_days+' leave days remaining.',sources:['Employee database']} :
      {answer:'No employee record was found for '+id+'.',sources:[]};
  }
  if (kind === 'ticket') {
    const id = question.match(/\bE\d{3}\b/i)?.[0].toUpperCase();
    if (!id) return {answer:'Please include your employee ID and a short ticket description.',sources:[]};
    const result = mcp ? await mcp.call('create_ticket',{employee_id:id,summary:question}) : {id:'DEMO'};
    return {answer:'Ticket '+result.id+' created.',sources:['Helpdesk ticket tool']};
  }
  const hits = await retrieve(question,pool);
  if (!hits.length || hits[0].score < 0.22) return {answer:UNKNOWN,sources:[]};
  const p = hits[0];
  return {answer:p.body,sources:[p.id+' — '+p.title]};
}
export async function makeGraph(deps) {
  const { StateGraph, Annotation, START, END } = await import('@langchain/langgraph');
  const State = Annotation.Root({question:Annotation(), result:Annotation()});
  return new StateGraph(State)
    .addNode('helpdesk',async s=>({result:await answer(s.question,deps)}))
    .addEdge(START,'helpdesk').addEdge('helpdesk',END).compile();
}