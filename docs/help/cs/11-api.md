# API parametry a integrační scénáře

API S3C Manageru je REST JSON rozhraní pod prefixem `/api/v1`. Slouží pro integrace s ITSM, CMDB, EA repository, Backstage, importními pipeline, reportingem a auditními exporty.

## Teoretický význam API

API je smlouva mezi S3C Managerem a okolními systémy. V enterprise prostředí by API nemělo jen “nějak vracet data”. Musí držet stabilní identifikátory, role, audit, importní dry-run, exportní manifesty a jasné chování při chybách. Externí ITSM může řešit ticketing, CMDB může řešit CI/asset evidence a EA repository může držet modely; S3C Manager přes API poskytuje governance kontext služby, capability a C3 vazeb.

> **Procesní vazba:** API podporuje ITIL integration mezi service catalogue, ITSM, CMDB a knowledge managementem. TOGAF/ArchiMate integrace využívá capability, application, data a technology vrstvy. Backstage export je vhodný pro developer portal, ale S3C zůstává governance cockpitem.

## Obecná pravidla API

| Pravidlo | Popis | Dopad pro integraci | Chyba, které se vyhnout |
| --- | --- | --- | --- |
| Base path | Všechny aplikační endpointy jsou pod `/api/v1`. | Reverse proxy musí propouštět prefix a cookies/headers. | Volat frontend route místo API route. |
| Auth | Local login, SSO a session/token model podle runtime. | Zápisy vyžadují přihlášení a roli. | Použít osobní admin účet pro automatizaci. |
| Role | viewer čte, editor zapisuje katalog/import, admin spravuje systém. | Integrace má mít minimální nutnou roli. | Dát admin token pipeline, která jen čte export. |
| Content-Type | `application/json`, `text/csv`, `application/xml` podle endpointu. | Server parser se řídí typem obsahu. | Poslat CSV jako JSON. |
| Dry-run | Importní dry-run vrací report bez zápisu. | Automatizace má nejdřív validovat, až pak commitovat. | Commitovat neověřený soubor. |
| Stable IDs | `service_id`, C3 `uuid`, external_id. | Upsert, graph, mapping a audit. | Přegenerovat ID při každém exportu. |
| Pagination | `limit`, `offset`, případně `page`. | Velké katalogy se nečtou najednou. | Stahovat vše bez limitu v UI interakci. |
| Error handling | HTTP 4xx pro validaci/auth, 5xx pro server. | Integrace má ukládat response body a correlation kontext. | Ignorovat warnings v import issue. |
| Audit | Zápisy se mají projevit v audit logu nebo domain audit tabulkách. | Traceability pro governance a bezpečnost. | Obcházet API přímým DB zápisem. |

## Auth, session a preference

| Endpoint | Metoda | Parametry / body | Výsledek | Role |
| --- | --- | --- | --- | --- |
| `/auth/modes` | GET | bez parametrů | Povolené způsoby přihlášení. | public |
| `/auth/login` | POST | `username`, `password` | Local login, session/token. | public |
| `/auth/sso` | GET | trusted headers z proxy | SSO login nebo redirect. | public přes proxy |
| `/auth/me` | GET | session/token | Aktuální uživatel, role, profil. | auth |
| `/auth/me` | PATCH | `display_name`, `email`, `given_name`, `surname`, `department`, `phone` | Upravený profil. | auth |
| `/auth/change-password` | POST | `current_password`, `new_password` | Změna lokálního hesla. | auth/local |
| `/auth/logout` | POST | session/token | Odhlášení. | auth |
| `/auth/preferences` | PUT | `preferred_lang` a podporované preference. | Jazyk a téma uložené přímo u uživatele. | auth |

## Services API

| Endpoint | Metoda | Parametry / body | Výsledek | Role |
| --- | --- | --- | --- | --- |
| `/services` | GET | `q`, `search`, `status`, `service_type`, `portfolio_code`, `lifecycle_stage_code`, `criticality_code`, `review_due`, `owner`, `requestable`, `page`, `limit` | Filtrovaný seznam služeb. | read |
| `/services/export/csv` | GET | stejné filtry jako list | CSV export aktuálního výběru. | read |
| `/services/:id` | GET | `id` = service_id nebo interní ID podle implementace | Detail služby. | read |
| `/services/:id/360` | GET | `id` | Agregovaný Service 360 model. | read |
| `/services` | POST | service payload: `service_id`, `title`, type/status/lifecycle, popisy, owner, SLA, classification. | Nová služba. | editor |
| `/services/:id` | PUT | Hlavní pole služby. | Aktualizovaná služba. | editor |
| `/services/:id` | DELETE | `id` | Soft/hard delete podle implementace. | admin |
| `/services/:id/offerings` | GET/POST/PUT/DELETE | offering_code, title, description, requestable, approval_required, lead_time, target_audience, support_tier, billing_model, price_reference, is_default, status. | Service offerings. | read/editor |
| `/services/:id/support-model` | GET/PUT | support owner, resolver group, hours, channel, escalation, maintenance. | Support model. | read/editor |
| `/services/:id/audience` | GET/PUT | audience type, business unit, region, eligibility, offering_id. | Audience policies. | read/editor |
| `/services/:id/operational-links` | GET/POST/PUT/DELETE | link_type, title, url, offering_id, sort_order. | Operational links. | read/editor |
| `/services/:id/domains` | PUT | domain codes array | Dostupnost služby v doménách. | editor |
| `/services/:id/roles` | GET/PUT | role assignments. | Ownership/steward/reviewer vazby. | read/editor |
| `/services/:id/sla` | GET/POST/DELETE | SLA override fields. | SLA záznamy. | read/editor |
| `/services/:id/graph` | GET | `depth`, `mode` | Graf jedné služby. | read |
| `/services/:id/impact` nebo `/impact/services/:id` | GET | `direction`, `depth` | Dopadová analýza. | read |

## C3, capabilities a taxonomy API

| Endpoint | Metoda | Parametry / body | Výsledek | Role |
| --- | --- | --- | --- | --- |
| `/taxonomy/c3` | GET | `q`, `item_type`, `status`, `parent_uuid`, `limit`, `offset` | C3 taxonomy list. | read |
| `/taxonomy/c3/:uuid` | GET | `uuid` | C3 detail. | read |
| `/taxonomy/c3` | POST | C3 entity payload: uuid/title/item_type/parent/status/source/raw. | Nová C3 položka. | admin/editor podle konfigurace |
| `/taxonomy/c3/:uuid` | PUT | C3 fields. | Aktualizovaná C3 položka. | admin/editor |
| `/taxonomy/c3/:uuid` | DELETE | `uuid` | Smazání/deaktivace C3 položky. | admin |
| `/taxonomy/mapping/:serviceId` | GET | `serviceId` | Mapování služby na C3. | read |
| `/taxonomy/mapping/:serviceId` | PUT | `c3_uuid`, `mapping_type_code`, `is_primary`, `mapping_note` | Upsert service C3 mappingu. | editor/admin |
| `/taxonomy/mapping` | PUT | `changes: [{ service_id, c3_uuid, from, to }]` | Hromadná změna vazeb z mapy, všechno nebo nic. Role: `primary`, `supporting`, `null`. | editor/admin |
| `/capabilities/service-map` | GET |  | Služby, schopnosti, vazby a povinné závislosti. | read |
| `/capabilities/lvl3` | GET | filters podle implementace. | L3 capability list. | read |
| `/capabilities/coverage` | GET | `spiral`, `domain`, `lifecycle`, `owner`, `readiness` | Pokrytí schopností. | read |
| `/capabilities/gaps` | GET | spiral/domain/owner/readiness filters. | Capability gaps. | read |
| `/capabilities/overlaps` | GET | spiral/domain/owner filters. | Capability overlaps. | read |
| `/taxonomy/spiral` | GET/POST | spiral code, title, status, active flag. | FMN spiral reference. | read/admin |
| `/taxonomy/spiral/activate/:code` | PUT | `code` | Aktivuje baseline. | admin |
| `/taxonomy/c3/:uuid/links/app` | POST/DELETE | `c3_application_id`, `link_role` | Application links. | admin |
| `/taxonomy/c3/:uuid/links/data-object` | POST/DELETE | `c3_data_object_id`, `link_role` | Data object links. | admin |
| `/taxonomy/c3/:uuid/links/tin` | POST/DELETE | `c3_tin_id`, `link_role` | TIN links. | admin |
| `/taxonomy/c3/:uuid/links/c3-service` | POST/DELETE | `c3_service_id`, `link_role` | C3 service links. | admin |

## Graph a impact API

| Endpoint | Parametry | Výsledek | Používá stránka |
| --- | --- | --- | --- |
| `GET /graph/overview` | search/status/portfolio/service_type/relation/domain/compact podle UI. | Globální service graph. | `/services/graph` |
| `PUT /graph/overview/layout` | node positions. | Uložený layout a audit. | `/services/graph` |
| `GET /graph/c3-relations` | `search`, `domain_code`, `l3_page_id`, node type filters. | C3 graph relations. | `/c3/capability-map-spiral7` |
| `GET /impact/services/:id` | `direction`, `depth` | Impact paths. | `/services/{id}/graph` |
| `GET /flavours?all=1` | `all=1` | Historical variant evidence nodes. | `/services/graph` |
| `GET /taxonomy/domains` | bez nebo filters. | Domain chips. | `/services/graph`, C3 mapy. |

## Governance a readiness API

| Endpoint | Metoda | Parametry / body | Výsledek | Role |
| --- | --- | --- | --- | --- |
| `/readiness/summary` | GET | `limit`, volitelně `service_id` | Counts, groups, rules, exceptions. | read |
| `/readiness/services/:id` | GET | `id` | Readiness jedné služby. | read |
| `/readiness/services/:id/exceptions` | POST | `rule_key`, `reason`, `expires_at` | Výjimka pravidla. | editor/admin |
| `/readiness/services/:id/exceptions/:ruleKey` | DELETE | `ruleKey` | Zrušení výjimky. | admin/editor |
| `/governance/reviews` | GET | `limit`, filters podle implementace. | Review list. | read |
| `/governance/reviews` | POST | `service_id`, `review_type`, `assigned_to`, `due_at` | Nové review. | editor |
| `/governance/reviews/:id` | PATCH | `status`, volitelně defer expiry. | Změna review statusu. | reviewer/editor |
| `/governance/decisions` | GET | `limit`, `service_id`, `decision_type` | Decision log. | read |
| `/governance/decisions` | POST | `service_id`, `decision_type`, `decision`, `rationale`, `evidence`, `defer_expires_at` | Nové rozhodnutí. | reviewer/editor |
| `/governance/owner-load` | GET | `owner`, `limit` | Owner load overview/detail. | read |
| `/governance/owner-load/assignments` | GET | `owner`, `limit` | Owner role assignments. | read |

## Import, export a search API

| Skupina | Endpoint | Parametry / body | Výsledek |
| --- | --- | --- | --- |
| Import profiles | `GET /import/profiles` | bez | Seznam profilů/targetů. |
| Import batches | `GET /import/batches`, `/import/batches/:id` | `limit`, batch id. | Historie změn a detail importu. |
| Service CSV import | `POST /import/services/csv`, `/dry-run` | text/csv. | Commit nebo dry-run report. |
| Service JSON import | `POST /import/services`, `/services/dry-run` | JSON `items`, `relations`. | Commit nebo dry-run report. |
| C3 CSV/JSON import | `POST /taxonomy/{target}/csv`, `/sync`, dry-run varianty. | CSV/JSON a target. | C3 import run. |
| ArchiMate XML | `POST /taxonomy/c3/{target}/xml-archimate` | XML, `dry_run=true`. | C3 taxonomy import. |
| Export manifest | `GET /export/manifest` | `scope`. | JSON manifest. |
| Export bundle | `GET /export/bundle` | filters podle implementace. | Balík dat/export audit. |
| Export Backstage | `GET /export/backstage/catalog-info` | scope/options. | Backstage YAML/catalog-info. |
| Search | `GET /search/global` | `q` | Výsledky služeb, C3 a governance entit. |

## Admin a reference API

| Endpoint | Metoda | Parametry / body | Výsledek | Role |
| --- | --- | --- | --- | --- |
| `/admin/users` | GET/POST | user fields. | List/create users. | admin |
| `/admin/users/:id` | PUT | user fields. | Update user. | admin |
| `/admin/groups` | GET/POST/DELETE | group fields. | Groups. | admin |
| `/admin/groups/:id` | GET/PUT | group info. | Group detail/update. | admin |
| `/admin/groups/:id/permissions` | PUT | permissions array/grid. | Updated permissions. | admin |
| `/admin/groups/:id/members` | GET/POST/DELETE | userSub. | Group members. | admin |
| `/admin/web-settings` | GET/PUT | config key/value draft. | SSO/web settings. | admin |
| `/admin/logs` | GET | filters podle implementace. | Audit logs. | admin |
| `/ref/:table` | GET/POST/PUT/DELETE | row fields podle tabulky. | Reference data CRUD. | authenticated read/admin write |
| `/install/status`, `/install/summary`, `/install/repair`, `/install/seed-demo` | GET/POST | podle akce. | Installation/admin runtime. | admin/install |

## Integrační scénáře

- **ITSM integrace** — ITSM může odkazovat na — `request_channel_url` — , zakládat externí ticket a ukládat — `external_ticket_ref` — v external request logu. S3C drží governance context; ticket execution zůstává v ITSM.
- **CMDB integrace** — CMDB může dodávat service metadata, owner kontakty a vztahy. S3C není autodiscovery CMDB, ale umí číst/importovat governance metadata.
- **EA/ArchiMate integrace** — ArchiMate XML a C3 taxonomy endpoints propojují business procesy, aplikace, datové objekty, technology services a capability.
- **Backstage** — Export — `/api/v1/export/backstage/catalog-info` — poskytuje developer portal pohled, ale source of governance truth zůstává v S3C.
- **Reporting/BI** — Export manifest, bundle a read-only endpoints slouží pro reporting; zápisové integrace musí používat dry-run a audit.

## Časté chyby integrací

| Chyba | Dopad | Správný postup |
| --- | --- | --- |
| Integrace používá admin účet pro čtení. | Zbytečně velké riziko při kompromitaci. | Použít viewer nebo dedikovaný service account s nejmenší rolí. |
| Externí systém mění service_id. | Upsert založí duplicity. | Držet service_id jako trvalý business klíč. |
| Import pipeline ignoruje dry-run warnings. | Readiness a ref data se rozbijí až po commitu. | V CI/pipeline blokovat critical warnings podle pravidel organizace. |
| API consumer předpokládá, že C3 service = catalogue service. | Špatné mapování integrace. | Rozlišit C3 service entity a service_catalog service. |
| Direct DB write. | Obchází validaci, audit a cache. | Používat API; DB write jen migračně a s auditním záznamem. |
| Neukládá se response body při chybě. | Nelze zjistit, které pole selhalo. | Logovat status, endpoint, request id/correlation a response body. |

## MCP server pro AI asistenty

| Endpoint | Metoda | Použití |
| --- | --- | --- |
| `/api/v1/mcp` | POST | Protokol MCP (Streamable HTTP bez relací). Hlavička `Authorization: Bearer s3c_mcp_...` |
| `/api/v1/mcp/tokens` | GET, POST | Tokeny přihlášeného uživatele. |
| `/api/v1/mcp/tokens/{id}` | DELETE | Zrušení tokenu. |

Endpoint funguje jen s `MCP_ENABLED=true`, jinak vrací 404. Token z MCP neplatí pro ostatní API. Seznam nástrojů je v `docs/mcp.md`.

## Omezení podle skupin

Odpovědi API respektují oprávnění skupin. Skrytá hodnota je `null` nebo prázdný seznam. Dotaz na skrytou oblast, filtr nebo řazení podle skrytého údaje a zápis nepovoleného pole vrací 403, u zápisu se seznamem polí ve `fields`. Aktuální omezení vrací `GET /api/v1/auth/me` v poli `access`, kde `null` znamená bez omezení.

## Souběžné úpravy

Při `PUT /api/v1/services/{id}` pošlete v `expected_updated_at` hodnotu `updated_at`, kterou jste načetli. Když službu mezitím změnil někdo jiný, API vrátí 412 a nic neuloží.
