import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createMcpServer } from '../../src/tools.js';
import { isValidMcpToken } from '../../src/microsoft-auth.js';

export const config = {
  path: '/mcp',
  rateLimit: { windowSize: 60, windowLimit: 90, aggregateBy: ['ip'] }
};

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
  const auth = request.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : undefined;
  if (!isValidMcpToken(token)) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } catch (error) {
    console.error('Falha na solicitação MCP:', error instanceof Error ? error.message : 'erro desconhecido');
    return Response.json({ error: 'mcp_request_failed' }, { status: 500 });
  }
}
