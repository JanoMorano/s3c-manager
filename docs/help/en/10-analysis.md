# Graphs, impact and gaps

Analysis answers three questions: what a change of a service affects, where capabilities are not covered and why a service is not ready.

## Where to go

| Question | Page |
| --- | --- |
| How are services related? | Services → Relationship graph (`/services/graph`) |
| What does a change of one service affect? | service page → Relationships, or `/services/{id}/graph` |
| Which capability has no service? | Capabilities, view gaps (`/capabilities?view=gaps`) |
| Where do services overlap? | `/capabilities?view=overlaps` |
| Why can a service not be published? | Governance → Readiness (`/operations/readiness`) |

## Relationship graph

![Relationship graph](../../../frontend/public/img/help/en/graph.webp)

Filter by name, portfolio and state. Arrange the graph by dependencies or by portfolio, and choose how many steps from the selected service are highlighted. Click a service to select it, double-click to open its page. You can drag nodes; for editors the position is saved for everyone.

A thick line is a mandatory relation, a transparent one is not verified. The legend explains the colours.

## Impact of a change

Before you change or retire a service:

1. Open the service page and the tab **Relationships**. Look mainly at what depends on it.
2. Check which relations are mandatory and which are not verified. Confirm those with the owner first.
3. Look at the second and third step in the graph.
4. Find the owner and state of every affected service.
5. Record the result in Governance → Decisions.

The application does not allow you to delete a service that others depend on. The full list of impacts is also in the API, `GET /api/v1/services/{id}/impact`, and available to an AI assistant.

## What is wrong with a service

| Signal | Usual cause | Fix |
| --- | --- | --- |
| Blocked | No owner, SLA, offering or C3 capability. | The link at the failed rule on the service page. |
| Review overdue | The reviewer did not respond or is not assigned. | Decide, defer with a reason or assign someone else. |
| A retiring service has dependants | Others still use it. | Plan a replacement and record the decision. |
| The graph is empty | The service has no relations. | Add them in the editor. |
| Many unverified relations | They come from an import. | Confirm them or delete those that are not true. |

## Common mistakes

| Mistake | Correct approach |
| --- | --- |
| The closest node is taken as the most important. | The type of relation, whether it is mandatory and the state of the service decide. |
| The graph is taken as complete. | It shows only recorded relations. |
| A gap is closed by a formal mapping. | Map only a service that really provides the capability. |
