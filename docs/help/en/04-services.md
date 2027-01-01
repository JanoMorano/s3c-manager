# Catalogue, service page and editor

The service area is the core working space for service owners and catalogue administrators. It covers catalogue browsing, service list, service detail, graph view, editor, portfolio and new service intake.

## Why the service catalogue matters

A service is the main governance object. It connects consumer value, ownership, lifecycle, offering evidence, support model, dependencies, capability mapping and governance decisions.

## Main pages

| Page | Route | Purpose |
| --- | --- | --- |
| Catalogue browse | `/catalogue` | Business-friendly entry point for browsing service portfolios and audience views. |
| Service list | `/services/list` | Operational list with filters, search, columns and export. |
| Service graph | `/services/graph` | Visual relation map across services and dependencies. |
| Service detail | `/services/{id}` | Service page for owners, support, request and governance context. |
| Service detail graph | `/services/{id}/graph` | Focused graph around one service and its dependencies. |
| Service editor | `/services/{id}/edit` | Controlled edit form for lifecycle, owner, offering, support and mappings. |
| New service wizard | `/management/new-service` | Guided creation of a new catalogue service. |

## Service list

![Service list](../../../frontend/public/img/help/en/service-list.webp)

| Filter | What it does |
| --- | --- |
| Search services | Searches the name, ID, descriptions, audience and other texts. |
| Portfolio | Services of one portfolio. |
| Owner | Part of the name or e-mail of anyone with a role at the service. |
| State | Draft, active, ending, retired, or ending and retired together. |
| Completeness | Share of filled-in data, or services without an owner, a way to order or a C3 capability. |
| Domain | Services available in the domain. |

The coloured buttons below the filters show the most common gaps with the number of services. The column **Next step** offers the first gap that you can fix and opens the right part of the editor. The filters are part of the address, so you can send the link to a colleague. **Export CSV** saves the filtered services; editors and administrators see it.

## Service page

![Service page](../../../frontend/public/img/help/en/service-detail.webp)

| Tab | Content |
| --- | --- |
| Overview | Availability, restoration and delivery, description, value, what is included and excluded. |
| How to get it | Who can order the service and how, offerings, lead time and approval. |
| Support / SLA | Who supports the service, when and how to escalate, SLA and operational links. |
| Relationships | What the service depends on and what depends on it. |
| Governance | Readiness in detail, governance data, C3 mapping, history of owners and changes. |

The list on the right shows the publication rules. A failed rule has a link to the place where you fix it. **Edit** is for editors. **Order the service** is shown when the service has an ordering link.

## Editor

![Service editor](../../../frontend/public/img/help/en/service-editor.webp)

**Save draft** saves the changes even if some data is missing. **Save & publish** also makes the service active and is refused with the reasons when a mandatory rule fails. The service ID does not change after creation.

If someone else saved the service meanwhile, the application does not overwrite their version. It warns you, and you choose which version to keep.

Areas of the editor:

- **Identity and value:** ID, title, type, state, portfolio, descriptions and scope.
- **Offerings and SLA:** how to order the service, offerings, availability, restoration and delivery.
- **Ownership and support:** owner, delivery manager, support model and audience.
- **Relationships and C3 mapping:** dependencies and capabilities.
- **Evidence:** imported data, for administrators.

## Lifecycle

| State | Can change to |
| --- | --- |
| `draft` | design, active |
| `design` | draft, active |
| `active` | retiring, retired |
| `retiring` | active, retired |
| `retired` | retiring |

A change to `active` is the publication. It needs all mandatory rules to pass or to have a valid exception. A new service is always a draft.

## Readiness rules connected to a service

Readiness warnings usually come from missing owner, missing summary, incomplete C3 mapping, missing offering evidence, missing review date, unclear dependency classification or absent exception. Fix the source field rather than hiding the warning.

## Typical scenarios

- **Create a service:** Use the new service wizard, add owner and purpose, then complete mappings and readiness evidence.
- **Prepare for publication:** Open readiness, resolve missing fields, request review and record the decision.
- **Assess change impact:** Open the service graph and dependencies before editing relationships or lifecycle.
- **Retire a service:** Check replacements, consumers, decisions and dependencies before moving to retired.

## Common mistakes

Avoid using raw import evidence as the primary business description. Do not publish a service without owner, offering evidence and review context. Do not change dependencies without checking impact analysis.
