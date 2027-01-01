# API parameters and integration scenarios

The API lets other tools read catalogue, service, C3, governance and import context. It should be used with RBAC, authenticated sessions and clear ownership of integrations.

## General API rules

Use versioned endpoints, authenticated request links, least-privilege roles, stable query parameters and safe error handling. Retired endpoints should return explicit 410 responses until their compatibility window expires.

## API groups

| Group | Purpose |
| --- | --- |
| Auth and session | Login, refresh, current user and preferences. |
| Services | Catalogue list, service detail, editor data, relations and offerings. |
| C3 and capabilities | Taxonomy, capability coverage, maps and C3 entity families. |
| Graph and impact | Graph nodes, edges and impact analysis. |
| Governance and readiness | Review queues, decisions, exceptions and readiness diagnostics. |
| Import, export and search | Upload, dry-run, import execution, exports and global search. |
| Admin and reference | Users, groups, reference data, installation and logs. |

## Integration scenarios

- **ITSM portal:** Reads requestable service offerings and links users to the correct request channel.
- **EA repository:** Exchanges capability and architecture evidence without replacing the modelling tool.
- **Reporting dashboard:** Reads readiness, owner load, portfolio and decision metrics.
- **Import pipeline:** Pushes validated service or C3 evidence through dry-run and controlled execution.

## Common integration mistakes

Do not hard-code retired endpoints, bypass RBAC, parse user-facing labels as identifiers or ignore pagination. For write integrations, always test dry-run and audit output before enabling production execution.

## MCP server for AI assistants

`POST /api/v1/mcp` speaks the MCP protocol (Streamable HTTP, stateless) with the header `Authorization: Bearer s3c_mcp_...`. It works only with `MCP_ENABLED=true`, otherwise it returns 404. The token is not valid for the rest of the API. The tools are listed in `docs/mcp.md`.

## Group restrictions

Responses respect group permissions. A hidden value is `null` or an empty list. A request for a hidden area, a filter or sort by hidden data and a write of a field that is not allowed return 403; for a write with the names in `fields`. `GET /api/v1/auth/me` returns the current restrictions in `access`, where `null` means no restriction.

## Concurrent changes

Send the `updated_at` that you read as `expected_updated_at` in `PUT /api/v1/services/{id}`. If someone changed the service meanwhile, the API returns 412 and saves nothing.
