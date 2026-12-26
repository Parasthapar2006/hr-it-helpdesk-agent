import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
export async function connectMcp() {
  const client = new Client({name:'helpdesk-agent',version:'1.0.0'});
  await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./mcp-server.mjs',import.meta.url))],env:{...process.env}}));
  return {
    async call(name,args) {
      const result = await client.callTool({name,arguments:args});
      if (result.isError) throw new Error('MCP tool failed: '+(result.content?.[0]?.text ?? 'unknown error'));
      return JSON.parse(result.content[0].text);
    },
    close:()=>client.close()
  };
}
