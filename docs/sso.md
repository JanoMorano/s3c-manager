# Single Sign-On

S3C Manager supports two directory sign-in methods. Both open accounts of type
`AD / SSO`; a local account is never opened through the directory.

| Method | Use it when |
|---|---|
| **OpenID Connect** (recommended) | AD FS 2016+, Entra ID, Keycloak or another OIDC provider is available |
| **Trusted headers** | a reverse proxy (IIS, Apache, nginx) already does Kerberos/NTLM |

Keep one local administrator for the case when the identity provider is down.
With `AUTH_LOCAL_LOGIN=admin` other users cannot sign in with a local password.

## OpenID Connect

Flow: authorization code with PKCE, `state` and `nonce`; the ID token is verified
against the keys of the provider.

1. Register a confidential web client with the redirect URI
   `https://<host>/api/v1/auth/oidc/callback`.
2. Let the provider send the groups of the user in a claim of the ID token.
3. Set the variables and restart:

```env
AUTH_OIDC_ENABLED=true
AUTH_OIDC_LABEL=Přihlásit přes AD
AUTH_OIDC_ISSUER_URL=https://adfs.home.example/adfs
AUTH_OIDC_CLIENT_ID=s3c-manager
AUTH_OIDC_CLIENT_SECRET_FILE=/run/secrets/oidc_client_secret
AUTH_OIDC_REDIRECT_URI=https://s3c.home.example/api/v1/auth/oidc/callback
AUTH_OIDC_ADMIN_GROUPS=S3C-Admins
AUTH_OIDC_EDITOR_GROUPS=S3C-Editors
AUTH_OIDC_VIEWER_GROUPS=S3C-Readers
AUTH_OIDC_AUTO_PROVISION=true
AUTH_SSO_ALLOWED_DOMAINS=home.example
```

| Variable | Default | Description |
|---|---|---|
| `AUTH_OIDC_ISSUER_URL` | – | issuer; `/.well-known/openid-configuration` is read from it |
| `AUTH_OIDC_CLIENT_SECRET` / `_FILE` | – | client secret; empty for a public client |
| `AUTH_OIDC_SCOPES` | `openid profile email` | AD FS also needs `allatclaims` to put claims in the ID token |
| `AUTH_OIDC_USERNAME_CLAIM` | `preferred_username,upn,unique_name` | first claim found is the principal |
| `AUTH_OIDC_GROUPS_CLAIM` | `groups` | claim with group names, ids or distinguished names |
| `AUTH_OIDC_*_GROUPS` | – | groups separated by **semicolons**; the highest role wins |
| `AUTH_OIDC_AUTO_PROVISION` | `false` | create an account at the first sign-in |
| `AUTH_OIDC_DEFAULT_ROLE` | – | role when no group matches; empty = no access |
| `AUTH_OIDC_PROVIDER_LOGOUT` | `true` | sign-out also ends the provider session |
| `AUTH_OIDC_POST_LOGOUT_REDIRECT_URI` | – | must be registered at the provider |
| `NODE_EXTRA_CA_CERTS` | – | path to a mounted PEM file with an internal CA |

When groups are mapped, the role follows them at every sign-in. Changes made in
Administration → Users are overwritten. The last active administrator keeps the role.

Entra ID sends group object ids, and omits the claim for users in many groups;
assign only the S3C groups to the application there.

### Accounts

- The account is bound to `issuer` + `sub` at the first sign-in. Renaming the user
  in the directory does not create a second account.
- An account prepared in Administration → Users is linked by user name once.
- `AUTH_SSO_ALLOWED_DOMAINS` limits the accepted domains for both methods.

## Trusted headers

```env
AUTH_SSO_ENABLED=true
AUTH_SSO_SHARED_SECRET=<openssl rand -hex 32>
AUTH_SSO_SHARED_SECRET_HEADER=x-sso-secret
```

The proxy must **remove** incoming `X-Remote-*` and `X-SSO-Secret` headers, then set
them itself. Without the matching secret every header sign-in is refused. The older
names `AUTH_SSO_TRUSTED_PROXY_SHARED_SECRET` and `AUTH_SSO_TRUSTED_PROXY_HEADER`
still work. Values saved in Administration → Web override the environment.

## Troubleshooting

`/login?sso_error=<code>`:

| Code | Meaning |
|---|---|
| `provider_unavailable` | discovery failed: issuer URL, DNS, firewall or unknown CA |
| `rejected` | invalid response: clock skew, redirect URI or client secret |
| `expired` | sign-in took over 10 minutes, or the cookie was lost (HTTP/HTTPS mix) |
| `no_account` | no account and `AUTH_OIDC_AUTO_PROVISION=false`, or no role to create it with |
| `no_role` | the user is in no mapped group |
| `account_conflict` | the user name belongs to a local account or another directory identity |
| `missing_identity` | no claim from `AUTH_OIDC_USERNAME_CLAIM` was sent |
