# AI Assistants (MCP)

S3C Manager is an MCP server (Streamable HTTP, stateless). An assistant can search the catalogue, explain what blocks a service, show impacts and, with a write token, prepare changes.

## Turn it on

Set `MCP_ENABLED=true` and restart. The endpoint is `https://<your server>/api/v1/mcp`. It is off by default.

Each user then creates a token in **User profile → Access for AI assistants (MCP)**. The token is shown once, is valid for 7 to 365 days and can be revoked there.

## Connect a client

The client must support remote MCP servers with an `Authorization` header. Claude Code:

```bash
claude mcp add --transport http s3c https://s3c.example.org/api/v1/mcp \
  --header "Authorization: Bearer s3c_mcp_..."
```

Clients with a JSON configuration usually use:

```json
{
  "mcpServers": {
    "s3c": {
      "type": "http",
      "url": "https://s3c.example.org/api/v1/mcp",
      "headers": { "Authorization": "Bearer s3c_mcp_..." }
    }
  }
}
```

Sign-in through OAuth is not supported, so clients that accept only OAuth cannot connect.

## Tools

| Read | Write (editor or administrator, write token) |
| --- | --- |
| `search`, `list_services`, `get_service` | `create_service` (always a draft) |
| `get_service_impact`, `get_service_readiness`, `readiness_summary` | `update_service` (also publishes, through the publish gate) |
| `list_reviews`, `list_decisions` | `set_service_owner`, `add_relation` |
| `list_portfolios`, `capability_coverage` | `create_review`, `record_decision` |

There is no tool for deleting, imports, readiness exceptions, users or settings.

## Security

- A tool calls the normal API as the owner of the token. Roles, [group permissions](group-permissions.md), validation, conflict detection, the publish gate and the audit log apply.
- A token works only for MCP, not for the rest of the API. Only its SHA-256 hash is stored.
- A token stops working when it expires, when the user is disabled, changes or must change the password, and when an administrator resets the password or revokes the token in Administration → Users.
- A token of an AD/OIDC user also needs a sign-in within the last 30 days (`MCP_SSO_MAX_IDLE_DAYS`), because an account disabled only in the directory is not known to the application.
- The audit log marks changes made through MCP with the number of the token.
- What an assistant reads goes to the provider of its model. Allow MCP only for assistants that may process your data; on a classified network use a model that runs inside it.
- Texts in the catalogue can contain instructions aimed at an assistant. Prefer read-only tokens and let the client ask before every change.
