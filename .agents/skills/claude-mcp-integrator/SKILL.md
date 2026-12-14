---
name: claude-mcp-integrator
description: Model Context Protocol (MCP) server configuration, setup, and tool integration for Claude and Antigravity agents. Supports GitHub, Supabase, Postgres, Brave Search, Filesystem, and Puppeteer MCP servers. Use when configuring or extending agent MCP toolsets.
---

# Claude MCP (Model Context Protocol) Integrator Skill

This skill explains how to connect external data sources, databases, browsers, and APIs using the Model Context Protocol (MCP).

## Popular MCP Servers & Configuration

Place your MCP configuration in `mcp_config.json` at the project or global configuration root:

```json
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres", "postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres"]
    },
    "brave-search": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-brave-search"],
      "env": {
        "BRAVE_API_KEY": "YOUR_BRAVE_KEY"
      }
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "YOUR_GITHUB_PAT"
      }
    },
    "puppeteer": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-puppeteer"]
    }
  }
}
```

## MCP Capabilities
- **Database Querying**: Inspect live Postgres schemas, run read-only analytical queries, verify order statuses directly without writing throwaway scripts.
- **Automated Browser Testing**: Puppeteer MCP navigates the live app, clicks buttons, takes screenshots, and validates UI state in headless Chrome.
- **GitHub Integration**: Manage issues, PRs, branch merges, and commit history directly through the agent.
