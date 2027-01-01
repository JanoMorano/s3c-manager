# Group Permissions

Administration → Groups decides which service data a user sees and edits.

## Rules

1. The role is the upper limit. A group never gives a viewer the right to edit.
2. Administrators are not restricted.
3. **Visible data:** nothing selected = no restriction. As soon as one of the user's active groups selects something, the user sees only the selected data.
4. **Editable data** works the same way. Data that can be edited is also visible.
5. Selections from several groups add up.
6. **Reference data** adds a right: an editor may maintain the selected tables, which otherwise needs an administrator.
7. The service name, ID and timestamps are always visible.

A change applies to the next request; the user does not have to sign in again.

## What a restricted user notices

- Hidden values are `null` or an empty list in the API and missing on pages.
- Pages and endpoints about hidden data (for example SLA, relations, history) return 403.
- Filtering and sorting by hidden data returns 403. Full-text search looks only in the name and ID.
- The CSV export of the service list leaves hidden data out. All other exports, and every import, need full access.
- Saving a form keeps hidden values. A change of data that the user may not edit returns 403 with the names of the fields.

Dashboards and portfolios show totals that include hidden data, such as the number of blocked services.

## Before upgrading from 1.4 or older

Earlier versions stored the selections but did not enforce them. List what will start to apply:

```sql
SELECT g.group_code, p.scope, p.permission, COUNT(*) AS selected,
       (SELECT COUNT(*) FROM platform.app_user_group ug WHERE ug.group_id = g.id) AS members
FROM platform.app_group g
JOIN platform.app_group_permission p ON p.group_id = g.id
WHERE g.is_active
GROUP BY g.id, g.group_code, p.scope, p.permission
ORDER BY 1, 2, 3;
```

Members are matched by user name. Members entered as an e-mail address or a numeric id are converted during the upgrade when they identify exactly one user. Others stay in the list without effect; remove them and add the user again.

## For developers

`middleware/src/services/access.service.js` maps fields, endpoints and filters to the resources. When you add a service column, add its name there. An unknown column of a service record is hidden from users who do not see "Other and imported data". `test/integration/access.test.js` reads every GET route from the sources and fails when a planted value reaches a restricted user.
