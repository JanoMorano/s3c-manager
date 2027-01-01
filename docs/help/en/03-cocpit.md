# Overview and my tasks

The overview is the first page after sign-in. It shows what is waiting, and every item leads to the place where you resolve it.

![Overview](../../../frontend/public/img/help/en/overview.webp)

## The numbers at the top

| Number | Meaning | Leads to |
| --- | --- | --- |
| services in total | all services including drafts and retired ones | service list |
| ready | services that nothing prevents from being published | Governance → Readiness |
| blocked | services that fail at least one mandatory rule | Governance → Readiness |
| reviews overdue | assigned reviews and service review dates that have passed | Governance → Reviews |

A service can count twice in "reviews overdue": once for an assigned review and once for its own review date.

## Work queue

| Kind | What it is | What to do |
| --- | --- | --- |
| Blocker | The service lacks mandatory data, such as an owner or an SLA. | The link on the right opens the right part of the editor. Without the right to edit it opens the service. |
| Overdue | An assigned review or the service review should have been done. | Finish the review or start a new one. |
| Data quality | Relations between services that nobody confirmed, usually from an import. | Check the relations in the graph. |

**Only mine** keeps the services where you are the owner, steward or delivery manager, and the reviews assigned to you. The queue refreshes every minute.

> A service is "yours" when the e-mail or name in its role matches the e-mail, user name or display name in your profile. If "Only mine" is empty and should not be, check the e-mail in your profile first.

## My tasks

The page `/cockpit/my-tasks` shows only your work:

- **My reviews** assigned to you, with the due date.
- **Blockers** of your services.
- **My services** and their next review.
- **Latest decisions** that concern you.

## What to do by role

| Role | Start here | Then |
| --- | --- | --- |
| Service owner | Overview → Only mine | Remove blockers, complete the data and ask for a review. |
| Reviewer | My tasks or Governance → Reviews | Check readiness, decide and write the rationale. |
| Manager | the numbers and Governance → Summary | See who has the next step and which owner is overloaded. |
| Architect | Capabilities and C3 | Go through gaps and overlaps and correct mappings. |
| Administrator | Overview → All services | When many services lack the same data, look for the cause in reference data or the import. |

## Common questions

| Question | Answer |
| --- | --- |
| Why is a retired service blocked? | The rules apply to all services. Add the data or ask an administrator for an exception. |
| Why does "blocked" differ from the filter Completeness below 50%? | Blockers come from mandatory rules, completeness from the amount of filled-in data. A service with 60% can be blocked. |
| Why do I see only the total number of services? | Your group has no access to readiness or reviews. See [08 Administration](08-admin.md). |
| Why is there no overview? | The Governance module is off. The service list works without it. |
