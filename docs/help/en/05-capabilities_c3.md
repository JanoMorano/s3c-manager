# Capability management, C3 taxonomy and FMN spirals

Capability and C3 views explain what a service supports and where architectural or operational gaps exist. They help architects and capability managers connect services to C3 capabilities, FMN spirals, applications, data objects and technology interactions.

## Link map

The page **Capabilities and C3 → Link map** shows which services provide which capabilities. Editors and administrators may change the links.

![Link map: services in capability boxes](../../../frontend/public/img/help/en/service-map.webp)

- A **main service** provides the capability. A service has at most one main capability.
- A **supporting service** contributes to it.
- A capability that is **not covered** has no main service. **No active service** means that only a draft, a design or a service being retired provides it.

### How to change a link

1. In the **Map** view drag a service by its grip ⠿ to another capability. Or tap the service and then tap the target.
2. In the **Canvas** view draw a line from the blue point to a capability. Tap a line to change main to supporting, and supporting to none.
3. Changes are collected in a draft. **Undo** takes back the last step, **Discard** all of them, **Save** writes them together.

An active service needs a main capability that is fully described (application, data object and interaction). The map refuses any other change.

### Outage simulation

On the Canvas choose **Simulate an outage** and tap a service. Services that depend on it and capabilities that go down turn red. The simulation changes nothing.

## Mental model

Capabilities describe what the organization needs to do. C3 taxonomy items provide structured command, control and communication context. Services provide concrete fulfilment. FMN spirals provide baseline grouping. The value comes from the relationships between these layers.

## Main pages

| Page | Route | Purpose |
| --- | --- | --- |
| Capabilities workspace | `/capabilities` | Overview of coverage, gaps and overlaps. |
| Capability detail | `/capabilities/{slug}` | Capability context, linked services and evidence. |
| Capability maps | /c3/capability-map-spiral7 and related routes | Visual map of C3 capabilities by baseline or spiral. |
| Expert C3 reference | `/c3/list` | Administrative list of C3 entities and taxonomy records. |
| C3 entity detail | `/c3/{uuid}` | Read or edit detailed C3 entity evidence. |
| Spirals | `/spirals` | FMN spiral and baseline overview. |

## C3 entity workspace

- **Classification and hierarchy:** Entity type, parent, level, spiral and taxonomy placement.
- **Identity:** External ID, title, UUID and source identifiers.
- **Description:** Human-readable explanation of purpose and scope.
- **Source and quality:** Import provenance, modification date and evidence quality.
- **Links and completeness:** Relations to services, applications, data objects and capabilities.
- **Raw JSON / code editor:** Technical evidence preserved for expert admins and imports.

## How to create and link a capability

Create or import the capability, verify hierarchy and external ID, map it to C3 and FMN context, link services that fulfil it, then review coverage gaps and overlaps. The final step is a governance decision or readiness action when a gap materially affects a service.

## Governance impact

Missing capability mapping can block publication, lower readiness score or trigger architecture review. A capability gap is not automatically a failure, but it must be understood and either resolved or accepted as a documented decision.
