import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import pg from 'pg';
const pool = new pg.Pool({connectionString:process.env.DATABASE_URL});
const server = new McpServer({name:'helpdesk-postgres',version:'1.0.0'});
server.tool('leave_balance','Get remaining leave days for an employee', {employee_id:z.string()}, async ({employee_id}) => {
  const r = await pool.query('SELECT employee_id,leave_days FROM employees WHERE employee_id=$1',[employee_id.toUpperCase()]);
  return {content:[{type:'text',text:JSON.stringify(r.rows[0] ?? null)}]};
});
server.tool('create_ticket','Create a helpdesk ticket', {employee_id:z.string(),summary:z.string()}, async ({employee_id,summary}) => {
  const r = await pool.query('INSERT INTO tickets(employee_id,summary) VALUES($1,$2) RETURNING id',[employee_id,summary]);
  return {content:[{type:'text',text:JSON.stringify(r.rows[0])}]};
});
await server.connect(new StdioServerTransport());
