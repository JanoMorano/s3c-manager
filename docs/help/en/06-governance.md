# Readiness, reviews and decisions

Governance turns service catalogue evidence into auditable decisions. It covers readiness gates, review queues, decision records, exceptions, owner load and risk signals.

## Governance meaning

The application does not only store services. It helps decide whether a service is ready to publish, change, operate or retire. The governance layer preserves why a decision was made and what evidence existed at that time.

## Pages

| Page | Address | Purpose |
| --- | --- | --- |
| Readiness | `/operations/readiness` | Which services pass the publication rules, and exceptions. |
| Reviews | `/operations/reviews` | Assigned reviews by state. |
| Decisions | `/operations/decisions` | The log of decisions. |
| Summary | `/operations` | Blockers, reviews, decisions, owner load and data quality together. |

The older address `/operations/owner-load` leads to the owner load panel of the Summary.

## Readiness

![Service readiness](../../../frontend/public/img/help/en/readiness.webp)

| Tile | Meaning |
| --- | --- |
| Blocked | At least one mandatory rule fails. Start here. |
| Warnings | Only optional rules fail. Publication is possible. |
| Ready | All rules that are turned on pass. |
| Exceptions expiring | Exceptions that end within 30 days. |

Select a service to see what is missing, why it matters and how to fix it. The mandatory rules in a new instance are: an owner, an offering or a price, a lifecycle state, a primary C3 capability and an SLA.

## Exceptions

An exception allows publication although a rule fails. It applies to one service and one rule. **Only an administrator** approves or removes it; an editor has to ask for it.

1. The administrator opens Governance → Readiness and selects the service.
2. Below the failed rule they click **Exception**.
3. They write the reason and the end date, which must be in the future.

After the end date the rule applies again. Every exception and its removal is in the audit log.

## Governance reviews and decisions

A reviewer can approve, reject or defer. The decision should include scope, rationale, expiry or follow-up where applicable. This creates an audit trail rather than a hidden judgement in a field.

## Typical scenarios

- **Service blocked before publish:** Open readiness, fix missing evidence, request review, then record the decision.
- **Service approved with risk:** Ask an administrator for an exception with a reason and an end date, and record the decision.
- **Owner is overloaded:** Use owner load to redistribute responsibility or prioritize reviews.
- **Capability gap accepted temporarily:** Record the accepted risk and review date.
