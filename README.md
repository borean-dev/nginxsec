# NginxSec

> Audit Nginx configs in CI for alias traversal, proxy SSRF, weak TLS, and missing security headers.

**Live Browser Tool, Rule Docs & Hosted Team Workspaces:** [https://nginxsec.borean.dev](https://nginxsec.borean.dev)

## Quick Start (CLI)

```bash
bun run src/cli.ts --help
```

## GitHub Action

```yaml
- uses: borean-dev/nginxsec@v1
```

## Model Context Protocol (MCP) Server

Run natively over stdio under Node (`node` via the `.mcpb` Desktop Extension in Releases) or `bun run src/mcp.ts`:

- `audit_nginx_config`
- `harden_nginx_config`

## Zero Dependencies

Pure TypeScript engine and MCP stdio server — zero runtime npm dependencies.

## License

MIT — © 2026 [Borea](https://borean.dev)
