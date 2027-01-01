# Data import, dry-run validation and audit

Import brings service, reference, C3, FMN and integration evidence into the application. The safest workflow is profile selection, file upload, dry-run preview, issue review and then controlled execution.

## Import process theory

Import is a governed data intake process, not a blind upload. The application should show what will be created, updated, skipped or rejected before data is written to PostgreSQL.

## Route map

| Route | Purpose |
| --- | --- |
| `/import` | Import workspace for guided business import. |
| `/import/upload` | Upload page with import target and profile selection. |
| `/administration/import` | Administrative import profile management and reparsing. |

## Supported formats and targets

| Format | Typical target | Notes |
| --- | --- | --- |
| CSV | Services and reference data | Requires stable column names and encoding. |
| JSON | Services, C3 and integration payloads | Best for system-to-system exchange. |
| XLSX | Business-maintained import sheets | Useful when source data comes from spreadsheet owners. |
| ArchiMate XML | Architecture mapping evidence | Maps architecture elements into service and capability context. |

## Dry-run report

A dry-run should be read before execution. Focus on unknown reference values, duplicate service IDs, missing owner, unmapped C3 capability, invalid lifecycle value and rows that would overwrite existing data.

## Post-import actions

After import, open the service list, readiness queue, capability coverage and import audit. Imported evidence often needs owner confirmation, governance review or manual cleanup before publication.

## Who can import

Editors and administrators. Users whose group restricts visible or editable data cannot import.
