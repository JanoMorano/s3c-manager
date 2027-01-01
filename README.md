# S3C Manager - Service & Capability Governance Cockpit

[![CI](https://github.com/JanoMorano/s3c-manager/actions/workflows/modular-ci.yml/badge.svg?branch=main)](https://github.com/JanoMorano/s3c-manager/actions/workflows/modular-ci.yml)
![License](https://img.shields.io/badge/license-MIT-green)
![Docker](https://img.shields.io/badge/docker-ready-2496ED)

Lightweight, self-hosted service and capability governance cockpit for organizations that need to map services to capability, C3, and FMN structures, manage readiness, coverage, ownership, and decisions without adopting a heavy enterprise platform.

> **Stack:** Next.js 16.5 · React 19.3 · Express 5.3 · PostgreSQL 16 · Docker Compose

## What's New in V1.6 - Link Map & Simpler Installation

- **Link map** (Capabilities → Link map): which services provide which capabilities. Drag services between capabilities on the map, or draw links on the canvas, and save the prepared changes together.
- **Outage simulation:** switch a service off and see which services and capabilities it takes down.
- **Editors change links:** mapping services to capabilities no longer needs an administrator.
- **New installer:** four steps with real checks of the environment. An interrupted installation can be continued.

See [V1.6 Release Notes](docs/releases/v1.6.md).

## What's New in V1.5 - New Layout, Enforced Permissions, SSO & AI Assistants

- **New layout:** a work queue on the overview (publish blockers, overdue reviews, unverified relations), rebuilt service list and service detail, and a usable phone layout.
- **Group permissions are enforced:** what a group is allowed to do now applies to every member who is not an administrator. Check your groups before upgrading. See [Group Permissions](docs/group-permissions.md).
- **Publish exceptions:** only an administrator can grant an exception from the publish check.
- **Single sign-on:** OpenID Connect sign-in (for example AD FS or Entra ID) with group-to-role mapping, next to local accounts and trusted-header SSO. See [Single Sign-On](docs/sso.md).
- **AI assistants (MCP):** an optional MCP server with personal read-only or read-write tokens. See [AI Assistants](docs/mcp.md).
- **Security and packages:** all dependencies updated, sessions can be invalidated, audit trail visible under Administration → Logs.
- **In-app help:** rewritten in Czech and English with current screenshots.

Version 1.4.0 was not released separately; its changes are part of 1.5.0. See [V1.5.1](docs/releases/v1.5.1.md), [V1.5 Release Notes](docs/releases/v1.5.md), [V1.4 Release Notes](docs/releases/v1.4.md) and [CHANGELOG](CHANGELOG.md).

**Upgrading:** back up the database first and follow the [Upgrade Guide](docs/upgrade.md).

See [Governance Cockpit](docs/governance-cockpit.md) for the end-to-end operating model.

## Product Positioning

S3C Manager sits between ITSM/CMDB tools, enterprise architecture repositories, developer/software catalogues, and spreadsheet-based governance. It borrows service catalogue discipline from tools such as iTop and ServiceNow, capability and portfolio thinking from EA repositories, and ownership metadata patterns from developer catalogues such as Backstage.

It is not positioned as "competition-free". The product is intentionally narrower: it focuses on the service-capability governance use case where teams need a practical, self-hosted cockpit without rolling out a full enterprise ITSM or EA platform.

For the detailed product boundary, see [Product Positioning](docs/product-positioning.md) and [Domain Model](docs/domain-model.md).

## What It Is

S3C Manager provides:

- a governed IT, business, technical, and application service catalogue
- service portfolio, lifecycle, readiness, ownership, and review management
- service offerings, SLA, support model, and contract-oriented metadata
- relationship graphs between services, capabilities, C3 entities, applications, and data objects
- capability and C3/FMN coverage, gap, overlap, and consolidation analysis
- governance review, decision history, audit trails, and import pipelines
- an optional C3 module for Spiral 6, Spiral 7, and custom capability maps

## Who It Is For

- service owners and service delivery managers
- enterprise and solution architects
- IT governance teams
- defence / FMN / C3 taxonomy administrators

## What It Is Not

- not a ticketing system
- not an incident, problem, or change management suite
- not a full CMDB autodiscovery platform
- not a billing engine or procurement workflow
- not a generic ArchiMate modelling repository
- not a replacement for enterprise ITSM or EA platforms where those platforms are already the system of record

## Quick Start in 5 Minutes

```bash
git clone https://github.com/JanoMorano/s3c-manager.git
cd s3c-manager
cp .env.example .env
# set JWT_SECRET and POSTGRES_PASSWORD / DB_PASSWORD
# set INSTALL_SETUP_TOKEN (openssl rand -hex 24); the install wizard asks for it
docker compose up -d
```

Then open:

- `http://localhost:8080`
- the first run redirects to `/install`
- create the first admin account in the install wizard; there is no shared default admin
- first-login password change is available as a wizard option for the first local admin

Install actions before READY require the `x-install-setup-token` header. `/api/v1/install/status` stays public so the
wizard can detect the current install mode.

### Offline / QNAP / Portainer package

`./build-amd64.sh` builds `s3c-manager.v<version>.tar.gz` with the application and PostgreSQL images, `portainer-stack.yml` and `.env.qnap`:

```bash
tar -xzf s3c-manager.v1.6.0.tar.gz
docker load -i s3c-manager.v1.6.0.tar
# set POSTGRES_PASSWORD, JWT_SECRET and INSTALL_SETUP_TOKEN in .env.qnap,
# then deploy portainer-stack.yml with those variables
```

Packages of published versions are on the [Releases](https://github.com/JanoMorano/s3c-manager/releases) page.

## Language Model

The application uses canonical locales `cs` and `en` with no locale prefix in
the URL structure.

Locale resolution order:

1. authenticated user preference `preferred_lang`
2. locale cookie `sc_locale`
3. browser/system language (`Accept-Language` or system locale for CLI/demo seed)
4. fallback `cs`

Legacy values such as `cz`, `cze`, and `cs-CZ` are normalized to `cs`.
Changing the language in the user profile updates both the persisted user
preference and the locale cookie. Demo seed content follows the resolved locale
used by the install or seed request.

If you want a full demo environment immediately:

```bash
APP_RUN_DB_INIT=true
INIT_WITH_TEST_SEEDS=true
INIT_WITH_C3_ENTITY_SEEDS=true
INIT_WITH_C3_BASELINE_TAXONOMY_SEED=true
INIT_WITH_C3_CAPABILITY_MAP_SEED=true
DEMO_SEED_LOCALE=en
```

## Requirements

| Area | Minimum | Recommended |
|---|---|---|
| CPU | 2 vCPU | 4 vCPU |
| RAM | 4 GB | 8 GB |
| Disk | 10 GB | 20 GB |
| Docker | 24+ | latest stable |
| Compose | v2.20+ | latest stable |

Tested on:

- Ubuntu 22.04
- macOS 14+
- Windows 11 + WSL2
- QNAP Container Station / Portainer

## Architecture

```text
Browser
  -> Next.js frontend (:3000 in container)
  -> Express middleware (:4000 in container)
  -> PostgreSQL 16 (schemas `platform`, `data`)
```

Canonical runtime:

- `app` = Next.js 16.5 + React 19.3 frontend and Express 5.3 middleware in one image
- `postgres` = PostgreSQL 16

Runtime dependency versions are controlled by the committed package manifests and lockfiles.

Database schema:

- `backend/db/postgres/schema/*.sql` are applied in order by `init/init-db-postgres.sh`, each once (checksums in `platform.schema_file_ledger`).
- Fresh installs restore `backend/db/postgres/baseline/baseline.sql` (rebuild with `scripts/build-schema-baseline.sh` after changing schema files).

## Main Features

- Service Catalogue: list, detail, edit, history, dashboard
- Service Graph: full catalogue graph (dependency or portfolio layout, filters, path highlight) and per-service graph, with saved node positions per view
- Offerings & SLA: requestable variants, service-level evidence, support windows
- Service Governance: readiness signals, ownership, review evidence, and decision support
- Capability Governance: capability coverage, gaps, overlaps, and consolidation evidence
- Imports: CSV/JSON dry-run + commit + audit trail
- C3 Taxonomy: Spiral 6 and Spiral 7 capability maps, C3 entities, and C3 dashboard
- Work queue: publish blockers, overdue reviews, and unverified relations in one list
- AI assistants: optional MCP server (`MCP_ENABLED=true`)
- Administration: users, groups and their permissions, audit trail, web settings, installation/modules, and reference data

## Modules

| Module | Mandatory | Description |
|---|---|---|
| `SERVICE_CATALOGUE_CORE` | Yes | service catalogue, relations, offerings, imports |
| `C3_TAXONOMY` | No | C3 taxonomy, capability map, C3 dashboard |

If `C3_TAXONOMY` is not enabled during installation, the application runs as a pure Service Catalogue deployment without C3 navigation, C3 dashboards, or C3 API overlays.

## Configuration

Configuration is provided through `.env` or Docker/Portainer environment variables.

Minimum required variables:

| Variable | Description |
|---|---|
| `JWT_SECRET` | JWT signing secret, at least 32 random characters |
| `POSTGRES_PASSWORD` | PostgreSQL password |
| `DB_PASSWORD` | the same password for the application layer |
| `INSTALL_SETUP_TOKEN` | required by the install wizard until the system is READY |

Optional: `AUTH_OIDC_ENABLED` and the other `AUTH_OIDC_*` variables ([SSO](docs/sso.md)), `MCP_ENABLED` ([MCP](docs/mcp.md)).

See the full list in [docs/installation.md](docs/installation.md).

## Screenshots

| | |
|---|---|
| **Overview** - Work queue and key figures<br>![Overview](frontend/public/img/help/en/overview.webp) | **Service list** - Filters, states and completeness<br>![Service list](frontend/public/img/help/en/service-list.webp) |
| **Service detail** - Ownership, readiness and relations<br>![Service detail](frontend/public/img/help/en/service-detail.webp) | **Readiness** - What blocks publishing<br>![Readiness](frontend/public/img/help/en/readiness.webp) |
| **Service graph** - Dependencies and path highlighting<br>![Service graph](frontend/public/img/help/en/graph.webp) | **Group permissions** - What members of a group may do<br>![Group permissions](frontend/public/img/help/en/group-permissions.webp) |

The in-app help (`/help`) has the full set in Czech and English.

## Documentation

- [User Guide](docs/user-guide.md)
- [Admin Guide](docs/admin-guide.md)
- [Installation](docs/installation.md)
- [Governance Cockpit](docs/governance-cockpit.md)
- [Product Positioning](docs/product-positioning.md)
- [Domain Model](docs/domain-model.md)
- [C3 Module](docs/c3-module.md)
- [Import Formats](docs/import-formats.md)
- [Modules](docs/modules.md)
- [Demo Guide](DEMO.md)
- [Upgrade Guide](docs/upgrade.md)
- [Single Sign-On](docs/sso.md)
- [Group Permissions](docs/group-permissions.md)
- [AI Assistants (MCP)](docs/mcp.md)
- [V1.6 Release Notes](docs/releases/v1.6.md)
- [V1.5.1 Release Notes](docs/releases/v1.5.1.md)
- [V1.5 Release Notes](docs/releases/v1.5.md)
- [V1.4 Release Notes](docs/releases/v1.4.md)
- [V1.3 Release Notes](docs/releases/v1.3.md)
- [V1.2 Release Notes](docs/releases/v1.2.md)
- [V1.1.2 Release Notes](docs/releases/v1.1.2.md)

## Import Examples

Imports are available through the admin UI and API.

Example payloads:

- [testdata/examples/services-minimal.csv](testdata/examples/services-minimal.csv)
- [testdata/examples/services-minimal.json](testdata/examples/services-minimal.json)
- [testdata/examples/relations-minimal.json](testdata/examples/relations-minimal.json)
- [testdata/examples/c3-taxonomy-minimal.json](testdata/examples/c3-taxonomy-minimal.json)

For details, see [docs/import-formats.md](docs/import-formats.md).

## Development

```bash
cd middleware && npm ci && npm test
cd ../frontend && npm ci && npm run lint && npm run lint:i18n && npm run lint:help && npm test && npm run build
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for coding and review rules.

## Security

See [SECURITY.md](SECURITY.md).

- cookie-backed JWT session, OpenID Connect sign-in, or trusted-header SSO behind a trusted proxy boundary
- RBAC: `viewer`, `editor`, `admin`, plus group permissions enforced by the API
- personal access tokens for MCP, stored only as hashes
- audit log for mutations and authentication failures
- production secrets should be supplied through env vars or mounted secret files
- production TLS termination is expected on a reverse proxy in front of the app
- GitHub Security Advisories for disclosure
- local development and tests must use the normal login flow, explicit JWTs, or mocked auth; there is no `DEBUG_BYPASS_AUTH` path
