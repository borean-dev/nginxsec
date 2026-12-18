import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'
import { audit } from './engine/index.ts'

const tools = ['audit_nginx_config', 'harden_nginx_config'].map((name) => ({
  name,
  description: name.startsWith('audit')
    ? 'Find Nginx security misconfigurations and line numbers'
    : 'Return a proposed hardened config for review, without writing files',
  inputSchema: {
    type: 'object',
    properties: { config: { type: 'string', description: 'Nginx configuration text' } },
    required: ['config'],
    additionalProperties: false,
  },
}))
export async function serveMcp() {
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity })
  for await (const line of input) {
    let id: string | number | null = null
    function send(body: object) {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, ...body }) + '\n')
    }
    let message
    try {
      message = JSON.parse(line)
    } catch {
      send({ error: { code: -32700, message: 'Parse error' } })
      continue
    }
    if (message?.jsonrpc !== '2.0' || typeof message.method !== 'string') {
      send({ error: { code: -32600, message: 'Invalid request' } })
      continue
    }
    if (!('id' in message)) continue
    id = message.id
    const { method, params } = message
    if (method === 'initialize') {
      const supported = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
      send({
        result: {
          protocolVersion: supported.includes(params?.protocolVersion)
            ? params.protocolVersion
            : supported[0],
          capabilities: { tools: {} },
          serverInfo: { name: 'nginxsec', version: '1.0.0' },
        },
      })
    } else if (method === 'ping') send({ result: {} })
    else if (method === 'tools/list') send({ result: { tools } })
    else if (method === 'tools/call') {
      const config = params?.arguments?.config
      if (!tools.some((t) => t.name === params?.name) || typeof config !== 'string') {
        send({ error: { code: -32602, message: 'Expected a listed tool and a config string' } })
        continue
      }
      try {
        const report = audit(config)
        const text = params.name === tools[0].name ? JSON.stringify(report.findings) : report.hardened
        send({ result: { content: [{ type: 'text', text }] } })
      } catch (e) {
        send({
          result: {
            isError: true,
            content: [{ type: 'text', text: e instanceof Error ? e.message : 'Invalid config' }],
          },
        })
      }
    } else send({ error: { code: -32601, message: 'Method not found' } })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await serveMcp()
