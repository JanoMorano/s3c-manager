# Installation, first-run wizard and operational prerequisites

The installer prepares the database, the first administrator account, enabled modules and optional seed or import data. It is the only part of the application available before normal sign-in, therefore it is protected by installation state and setup token.

## Why the installer matters

In an enterprise tool, installation is not just a technical form. It defines instance identity, security posture, database connectivity, first accountable administrator and enabled modules. From an ITIL perspective it moves the deployment into a ready-for-operation state. From a governance perspective it creates the first auditable base for service, capability and C3 management.

## Environment requirements

| Area | Minimum | Recommended | Why it matters |
| --- | --- | --- | --- |
| CPU | 2 vCPU | 4 vCPU | Frontend, middleware, PostgreSQL, imports and graphs can run at the same time. |
| RAM | 4 GB | 8 GB or more | PostgreSQL, Next.js runtime and import dry-runs need memory for larger files. |
| Disk | 10 GB | 20 GB plus backup space | Database, uploads, exports, logs and backups need persistent storage. |
| Docker | Docker Engine 24+, Compose v2.20+ | Current stable version | Standard local and production runtime. |
| Secrets | JWT secret and DB password | File secrets or vault | Authentication and database access must not depend on committed source files. |

## The 12 installer screens

The wizard starts with an application description and CZE/ENG language selection, then checks instance state and setup token, stores instance configuration, verifies secrets and database connectivity, creates the first admin, enables modules, plans data, previews imports, executes installation and shows the final summary.

- **01 Welcome:** Application purpose and language choice.
- **02 Setup token:** Instance state, setup token and install start.
- **03 Configuration:** Name, public URL, timezone, storage path and HTTPS mode.
- **04 Secrets:** JWT, DB credentials and safe secret handling checklist.
- **05 Admin:** First local administrator and password rules.
- **06 Connectivity:** PostgreSQL and schema readiness.
- **07 Modules:** Service Catalogue Core and optional C3 Taxonomy.
- **08 Data plan:** Reference data, business data and demo data choices.
- **09 Upload:** Initial CSV, XLSX or JSON files.
- **10 Preview:** Column, row, error and warning preview.
- **11 Execute:** Final install, seed, import and execution log.
- **12 Summary:** Result, version, schema, modules and import statistics.

## Key fields and choices

| Field / choice | Meaning | Validation | Impact |
| --- | --- | --- | --- |
| Application environment | CZE or ENG environment. | Only cs and en are accepted. | Sets the installer language and default locale cookie. |
| Setup token | Secret token for write steps before login. | Must match server configuration. | Without it the instance cannot be bootstrapped safely. |
| Base URL | Public URL used by real users. | Should match the production reverse proxy URL. | Affects links, SSO callbacks, personal queues and exports. |
| Storage path | Writable path inside the app runtime. | Must exist and be mounted. | Used by uploads, imports, exports and future attachments. |
| First admin | Root local administrator account. | Requires strong password and unique username. | Starts RBAC and administration ownership. |

## Administrator panel after deployment

After installation, administrators use Administration / Installation for readiness checks, schema information, repair signals, module state and operational diagnostics. It is not a second installer; it is a safe operational view of the installed instance.
