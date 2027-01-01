# Profile, roles and AI assistants

Open your profile by clicking your name in the bottom left corner, on a phone through **More**. The address is `/user-info`.

![User profile](../../../frontend/public/img/help/en/profile.webp)

## Profile data

| Field | What it is for |
| --- | --- |
| First name, surname, display name | Shown in reviews, decisions and the audit log. Use a person's name, not "admin". |
| E-mail | The application finds your services and reviews by it. It must match the e-mail in the role of the service. |
| Language | Czech or English. Help opens in the same language. |
| Department, phone | Contact details. |
| Avatar colour | Appearance only. |

Switch the light and dark theme with the sun or moon icon in the top right corner.

## Changing the password

Only users with a local account change the password in the profile. The change ends all your other sessions. Users who sign in with a company account (SSO) change it in the company system.

## Roles and permissions

| Role | What it allows |
| --- | --- |
| viewer | Read the catalogue, relations, readiness, reviews and decisions. |
| editor | Also create and edit services, relations, reviews and decisions, import, and see Capabilities and C3. |
| admin | Everything, including users, groups, reference data and approving exceptions. |

A group can narrow the access. Then you do not see some data or cannot edit it:

- A hidden value is shown as a dash. It does not mean that the data is missing.
- You cannot filter or sort by hidden data.
- Saving a change of data that you may not edit ends with an error that names the field.

The role at a service (for example owner) says who is responsible. It does not give you the right to edit the service.

## AI assistant (MCP)

You can connect the application to an AI assistant that supports the MCP protocol. The assistant can search the catalogue, explain what blocks a service or prepare a change. An administrator turns the feature on. When it is off, the profile has no section "Access for AI assistants".

![Tokens for AI assistants](../../../frontend/public/img/help/en/mcp.webp)

1. Enter the name of the token and its validity in the profile.
2. Tick **Allow changes** only if the assistant should also write. Editors and administrators see this option.
3. Copy the token. It is not shown again.
4. In the assistant set the server address from the profile and the header `Authorization: Bearer <token>`.

For Claude Code:

```
claude mcp add --transport http s3c https://your-address/api/v1/mcp --header "Authorization: Bearer s3c_mcp_..."
```

| The assistant can | The assistant cannot |
| --- | --- |
| search and read services, impacts, readiness, reviews, decisions, portfolios and capability coverage | delete, import, change users or settings |
| with changes allowed: create a draft, edit and publish a service, set the owner, add a relation, create a review, record a decision | approve a readiness exception |

> The assistant sees and may do exactly what you may. What it reads goes to the provider of its model. Use only an assistant that may process your data, and let it show you every change first.

Revoke a token in the profile. It also stops working when it expires, when the account is disabled and when an administrator resets the password.

## My services

The list at the bottom of the profile holds the services you own.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| I do not see my review | The e-mail in the profile must match the person the review is assigned to. |
| Part of the menu is missing | It needs a higher role, or the module is off. |
| I cannot change the password | The account comes from the company sign-in. |
| The application signed me out | An administrator changed the password, or you changed it on another device. |
