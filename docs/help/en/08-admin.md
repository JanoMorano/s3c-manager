# Users, groups, sign-in and reference data

Administration controls the safe operation of the instance: users, groups, roles, SSO, logs, reference data, import profiles, capability builder and installation diagnostics.

## Why administration matters

Good administration keeps the catalogue understandable and secure. Poor reference data or roles can confuse users, hide tasks from reviewers, break imports or expose functions to the wrong audience.

## Administration areas

| Area | Route | Purpose |
| --- | --- | --- |
| Overview | `/administration` | Entry point for administrative tasks. |
| Users | `/administration/users` | Local users, AD/SSO identity mapping, roles and language preference. |
| Groups | `/administration/groups` | RBAC grouping and membership. |
| Sign-in | `/administration/web` | State of OpenID Connect and SSO through headers. |
| Reference data | `/administration/catalogue-ref` | Controlled catalogues such as lifecycle, portfolio and classifications. |
| Logs | `/administration/logs` | Who changed what and when, with the values before and after. Read only. |
| Installation | `/administration/installation` | Installed state, modules, schema and repair signals. |

## Roles

| Role | What it allows |
| --- | --- |
| viewer | Read the catalogue, relations, readiness, reviews and decisions. |
| editor | Also create and edit services, relations, reviews and decisions, import, and see Capabilities and C3. |
| admin | Everything, including users, groups, sign-in, reference data, readiness exceptions and deleting services. |

The last active administrator cannot be disabled or demoted.

## Groups and access to data

The role is the upper limit. A group narrows it to selected data.

![Group permissions](../../../frontend/public/img/help/en/group-permissions.webp)

| Setting | Effect |
| --- | --- |
| Visible data | Nothing selected: only the role applies. As soon as you select something, members see only the selected data. |
| Editable data | The same for editing. What a member may edit, they also see. |
| Reference data | Editors may maintain the selected tables. Otherwise only an administrator may. |
| C3 taxonomy: Visible data | Which C3 data members see. Only administrators edit C3 data. |

- Selections from several groups add up. Administrators are not restricted.
- The name, ID and time of change of a service are always visible. An inactive group has no effect.
- A change applies at once, without signing in again.
- Restricted users cannot filter or sort by hidden data, and search looks only in the name and ID.
- The CSV export of the service list leaves hidden data out. Other exports and imports are not available to them.

> Totals on overviews include hidden data, such as the number of services without an owner.

> Before version 1.5 the permissions were only stored. After the upgrade all permissions of active groups apply. Check them first.

## Sign-in

| Method | Where to set it up |
| --- | --- |
| Local account and password | Administration → Users |
| OpenID Connect (AD FS, Entra ID, Keycloak) | environment variables `AUTH_OIDC_*` |
| SSO through headers of a reverse proxy | Administration → Sign-in and a secret in the environment |

The page Sign-in shows the state of OpenID Connect; you change it only in the environment. Groups in the company system decide the role at every sign-in. See `docs/sso.md`. Use headers only behind a proxy that removes them from client requests. Always keep one local administrator account.

## AI assistants (MCP)

Set `MCP_ENABLED=true` and restart. Users then create their own tokens in the profile, see [09 User](09-user.md). A token has the rights of its owner including group restrictions. Changing or resetting the password revokes the tokens. Valid tokens of all users are at the end of the **Users** page, where you can revoke them. Tokens of AD users stop working after 30 days without a sign-in (`MCP_SSO_MAX_IDLE_DAYS`). The change log shows the token number for changes made by an assistant. What an assistant reads goes to the provider of its model; for non-public data allow only an assistant with a model in your own network.

## Common scenarios

- **New reviewer cannot see tasks:** Check role, group membership, preferred language and assigned review ownership.
- **Import reports unknown portfolio code:** Add or correct reference data before re-running import.
- **Enable SSO:** Configure trusted headers or proxy integration, then test fallback local admin access.
- **New spiral baseline:** Use capability builder and verify it appears in capability maps and import baselines.
