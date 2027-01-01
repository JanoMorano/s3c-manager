# Installation, first-run wizard and operational prerequisites

The installer prepares the database, the first administrator account, enabled modules and optional seed or import data. It is the only part of the application available before normal sign-in, therefore it is protected by installation state and setup token.

## Environment requirements

| Area | Minimum | Recommended | Why it matters |
| --- | --- | --- | --- |
| CPU | 2 vCPU | 4 vCPU | Frontend, middleware, PostgreSQL, imports and graphs can run at the same time. |
| RAM | 4 GB | 8 GB or more | PostgreSQL, Next.js runtime and import dry-runs need memory for larger files. |
| Disk | 10 GB | 20 GB plus backup space | Database, uploads, exports, logs and backups need persistent storage. |
| Docker | Docker Engine 24+, Compose v2.20+ | Current stable version | Standard local and production runtime. |
| Secrets | JWT secret and DB password | File secrets or vault | Authentication and database access must not depend on committed source files. |

## The wizard: 4 steps

After the first start the application opens at `/install`.

### 1. Start

Choose the language, enter the setup token (the value of `INSTALL_SETUP_TOKEN` in the container settings) and select **Check the environment**.

| Check | When it fails |
| --- | --- |
| Database responds, writing, tables and database version | The installation does not continue. The check says what to fix. |
| Database password | Warning: the password is a default or sample value. |
| Encrypted connection (HTTPS) | Warning: the page is open over HTTP. |
| Number of reverse proxies | Warning: `TRUSTED_PROXY_HOPS` is not set. |

Warnings do not stop the installation, but solve them before production use.

### 2. Administrator

Create the first account. The password has at least 10 characters with an upper and lower case letter, a digit and a special character. If an administrator already exists (when repairing an installation), you can keep it.

### 3. Content

- **Capabilities and the C3 taxonomy:** capability maps, coverage and the link map.
- **Demo data:** eight services with the prefix `[DEMO]`.

Both can also be turned on later in Administration, on the Installation page.

### 4. Done

Sign in with the new account. You can remove `INSTALL_SETUP_TOKEN`. Load your data in [Import](07-import.md).

## When the installation is interrupted

After a page reload or a container restart enter the token again and choose **Continue the unfinished installation**.

## Administrator panel after deployment

After installation, administrators use Administration / Installation for readiness checks, schema information, repair signals, module state and operational diagnostics. It is not a second installer; it is a safe operational view of the installed instance.
