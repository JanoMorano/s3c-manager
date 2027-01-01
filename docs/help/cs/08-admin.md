# Uživatelé, skupiny, přihlašování a číselníky

Administrace řídí, kdo může s aplikací pracovat, jaké hodnoty se nabízejí ve formulářích, jak funguje SSO, jak se spravují C3 builder data, jak se kontroluje instalace a jak se dokládá auditní stopa.

## Teoretický význam administrace

Administrace je control plane aplikace. Pokud jsou špatně nastavené role, reference data, SSO, skupiny nebo importní profily, nebude správně fungovat ani katalog služeb. Admin proto nespravuje jen technické nastavení, ale také governance slovník, podle kterého se hodnotí služby, capability, C3 vazby, readiness a audit.

Dobrá administrace vytváří bezpečný rámec: uživatelé mají nejmenší nutná oprávnění, ref tabulky jsou stabilní, změny jsou auditované, SSO je předvídatelné, importy jsou dohledatelné a C3/FMN evidence má jasný zdroj.

> **Procesní vazba:** Administrace podporuje ITIL governance, information security management, service configuration management a knowledge management. TOGAF doplňuje správu architektonických referencí, capability builderu a datového slovníku. V bezpečnostním řízení odpovídá principům least privilege, traceability a separation of duties.

## Administrátorský rozcestník

| Sekce | Route | Účel | Riziko špatného nastavení |
| --- | --- | --- | --- |
| User Management | `/administration/users` | Účty, role, auth provider, aktivní stav. | Uživatel neuvidí úkoly, nebo naopak dostane příliš velká práva. |
| Group Management | `/administration/groups` | RBAC skupiny, field permissions, members. | Editor neupraví potřebná pole nebo uvidí citlivé sloupce. |
| Přihlašování | `/administration/web` | Stav OpenID Connect a nastavení SSO přes hlavičky. | Nefunkční login nebo špatné párování uživatelů. |
| Instalace | `/administration/installation` | Stav instalace, moduly, repair, demo seed. | C3 UI se nezobrazí nebo data nejsou inicializovaná. |
| Catalogue Reference | `/administration/catalogue-ref` | Číselníky pro service editor a filtry. | Import/ref validation varuje nebo blokuje hodnoty. |
| C3 Reference | `/administration/c3-ref` | Číselníky C3 a taxonomy nastavení. | Nekonzistentní C3 statusy, typy a baseline. |
| C3 Capability Builder | `/administration/c3-capability-builder` | Lokální správa capability vrstev a mapování. | Coverage a capability map přestanou odpovídat realitě. |
| Import | `/import`, `/administration/import` | Review, audit, reparse a raw diagnostics. | Chyby importu zůstanou skryté v datech. |
| Záznamy | `/administration/logs` | Čtení auditní stopy akcí. | Bez logů nejde prokázat, kdo změnil kritická data. |

## Uživatelé

Správa uživatelů na `/administration/users` nastavuje identitu, roli, typ přihlášení a aktivní stav. E-mail a display name nejsou kosmetika: ovlivňují Moje úkoly, review assignment, owner load, decision log a osobní fronty.

| Pole | Význam | Co ovlivní | Validace / doporučení |
| --- | --- | --- | --- |
| `username` | Login uživatele. | Auth, audit, admin list. | Povinné, server normalizuje lowercase. |
| `display_name` | Zobrazené jméno. | Review board, owner load, decision log, audit čitelnost. | Povinné/doporučené; nepoužívat jen technický login. |
| `email` | Kontaktní e-mail a assignment klíč. | `assigned_to`, Moje úkoly, osobní fronty, owner matching. | Lowercase, validní e-mail. Špatný e-mail rozbije personalizaci. |
| `given_name`, `surname` | Jméno a příjmení. | Profil, SSO, auditní čitelnost. | Volitelné, ale vhodné při AD/SSO. |
| `department` | Oddělení. | Owner reporting a organizační orientace. | Sladit s HR/AD slovníkem. |
| `role` | viewer, editor, admin. | Hlavní aplikační oprávnění. | Princip nejmenších nutných práv. |
| `auth_provider` | local nebo ad. | Zda se používá lokální heslo nebo externí identita. | AD vyžaduje external_principal. |
| `external_principal` | Identifikátor z AD/SSO. | Párování trusted headeru na účet. | Aktivní jen pro AD/SSO. Musí přesně sedět na proxy hlavičku. |
| `password` | Lokální heslo. | Local login. | U nového local účtu povinné; při editaci prázdné = beze změny. |
| `is_active` | Aktivní účet. | Přihlášení a dostupnost účtu. | Deaktivovat místo mazání kvůli auditu. |
| `last_login_at` | Poslední přihlášení. | Kontrola neaktivních účtů. | Read-only. |

## Role

| Role | Co smí | Komu ji dát |
| --- | --- | --- |
| viewer | Číst katalog, vazby, připravenost, revize a rozhodnutí. | Manažer, auditor, uživatel služeb. |
| editor | Navíc zakládat a upravovat služby, vazby, revize a rozhodnutí, importovat a vidět Schopnosti a C3. | Vlastník služby, správce katalogu, architekt. |
| admin | Všechno včetně uživatelů, skupin, přihlašování, číselníků, výjimek z připravenosti a mazání služeb. | Jen správci aplikace. |

Posledního aktivního administrátora nejde zablokovat ani mu odebrat roli.

## Skupiny a oprávnění k údajům

Role je horní mez. Skupina ji zužuje na vybrané údaje. Nastavíte ji v Administrace → Skupiny.

![Oprávnění skupiny](../../../frontend/public/img/help/cs/group-permissions.webp)

| Nastavení | Co dělá |
| --- | --- |
| Viditelné údaje | Nic nevybráno: platí jen role. Jakmile něco vyberete, členové vidí jen vybrané údaje. |
| Upravitelné údaje | Stejně, ale pro úpravy. Co smí člen upravit, to i vidí. |
| Správa číselníků | Vybrané číselníky smí upravovat i editor. Jinak jen administrátor. |
| Taxonomie C3: Viditelné údaje | Které údaje C3 členové vidí. Data C3 upravuje jen administrátor. |

Další pravidla:

- Když je uživatel ve více skupinách, výběry se sčítají.
- Administrátory skupiny neomezují.
- Název, ID a čas změny služby vidí každý.
- Neaktivní skupina neplatí.
- Změna platí hned, uživatel se nemusí znovu přihlásit.

Co omezený uživatel pozná:

| Místo | Co se stane |
| --- | --- |
| Stránky | Skryté údaje chybí, nebo je místo nich pomlčka. |
| Filtry a řazení | Podle skrytého údaje to nejde. |
| Hledání | Hledá jen v názvu a ID služby. |
| Export CSV seznamu služeb | Vynechá skryté údaje. |
| Ostatní exporty a importy | Nejsou dostupné. |
| Uložení | Změna nepovoleného údaje skončí chybou se jménem pole. |

> Souhrnné počty na přehledech zahrnují i skryté údaje, například počet služeb bez vlastníka.

Nová skupina:

1. Administrace → Skupiny → **Nová skupina**. Kód se později nemění.
2. Na záložce členů vyberte uživatele ze seznamu.
3. Na záložce oprávnění zaškrtněte údaje a uložte.
4. Ověřte výsledek přihlášením člena skupiny.

> Před verzí 1.5 se oprávnění jen ukládala. Po upgradu začnou platit všechna, která jsou u aktivních skupin nastavená. Zkontrolujte je předem.

## Přihlašování

| Způsob | Kde se nastavuje |
| --- | --- |
| Místní účet a heslo | Administrace → Uživatelé |
| OpenID Connect (AD FS, Entra ID, Keycloak) | proměnné prostředí `AUTH_OIDC_*` při nasazení |
| SSO přes hlavičky reverzní proxy | Administrace → Přihlašování a tajný klíč v prostředí |

### OpenID Connect

Stránka **Přihlašování** ukazuje, jestli je zapnutý, adresu poskytovatele, klienta a návratovou adresu. Změnit ho jde jen v prostředí aplikace. Roli určují skupiny z firemního systému a aktualizuje se při každém přihlášení. Postup je v dokumentaci `docs/sso.md`.

Když proměnná `AUTH_LOCAL_LOGIN` má hodnotu `admin`, místním heslem se přihlásí jen administrátor.

### SSO přes hlavičky

Použijte ho jen za proxy, která hlavičky od klienta zahazuje. Jinak by se kdokoli mohl vydávat za jiného uživatele.

| Nastavení | Význam |
| --- | --- |
| `auth.sso.enabled` | Zapne SSO přes hlavičky. |
| `auth.sso.header` | Hlavička s identitou uživatele. Musí odpovídat údaji external_principal u účtu. |
| `auth.sso.display_name_header` | Zobrazované jméno. |
| `auth.sso.email_header` | E-mail. Páruje uživatele s jeho službami a revizemi. |
| `auth.sso.given_name_header`, `auth.sso.surname_header`, `auth.sso.department_header` | Jméno, příjmení, oddělení. |

> Vždy si nechte jeden místní účet administrátora pro případ výpadku firemního přihlášení.

## AI asistenti (MCP)

Zapnete je proměnnou `MCP_ENABLED=true` a restartem. Uživatelé si pak v profilu vytvářejí vlastní tokeny, viz [09 Uživatel](09-user.md).

- Token má práva svého vlastníka včetně omezení ze skupin.
- Vytvoření i zrušení tokenu je v záznamech změn. Změny přes asistenta tam mají číslo tokenu.
- Platné tokeny všech uživatelů jsou na konci stránky **Uživatelé**, kde je můžete zrušit.
- Změna nebo obnovení hesla zruší i tokeny uživatele, zablokování účtu je vyřadí.
- Token uživatele z AD přestane platit po 30 dnech bez přihlášení (`MCP_SSO_MAX_IDLE_DAYS`).
- Data, která asistent přečte, odcházejí k provozovateli jeho modelu. Pro neveřejná data povolte jen asistenta s modelem ve vlastní síti.

## Reference data

Reference data určují hodnoty ve formulářích. Jejich změna není kosmetická: může ovlivnit importní validaci, readiness, filtry, grafy, portfolio reporting i historická data. RefTableEditor má mít inline add-row nahoře tabulky, inline edit a bezpečné delete.

| Tabulka / oblast | Kde se používá | Co ovlivní | Doporučení |
| --- | --- | --- | --- |
| `ref_ServiceType` | New service, service editor, filters. | Rozlišení business/technical/application/support služeb. | Kódy držet krátké a stabilní. |
| `ref_ServiceStatus` | Service list, detail, import. | Legacy/public stav služby. | Nezaměňovat s lifecycle_state. |
| `ref_RelationType` | Relationships a graphs. | Impact analysis a dependency semantics. | Každý typ musí mít jasný význam. |
| `ref_PortfolioGroup` | Portfolio, service list, dashboard. | Manažerské členění služeb. | Nemažte hodnotu používanou službami. |
| `ref_GlobalServiceGroup` | Service classification, import. | Globální reporting a seskupení. | Sladit se zdrojovým katalogem. |
| `ref_ServiceLine` | Service editor, reporting. | Delivery/service line odpovědnost. | Držet konzistentní s organizační strukturou. |
| `ref_OrganizationalElement` | Ownership, org reporting. | Manažerská odpovědnost. | Ideálně synchronizovat s HR/AD slovníkem. |
| `ref_NetworkDomain` | Domains, service availability, graph filters. | Viditelnost služby v doménách. | Každý domain code má mít popis. |
| `ref_SecurityClassification` | Service/C3 classification. | Bezpečnostní a publikační kontext. | Sladit s bezpečnostní politikou organizace. |
| `ref_SupportWindow` | SLA/support model. | Service support expectations. | Například 8x5, 16x5, 24x7. |
| `ref_Legacy variant evidenceStatus` | Legacy variant evidence. | Historická dostupnost varianty. | Nové varianty zakládat jako Service Offerings. |
| `ref_ServiceRole` | Role assignments. | Owner, steward, reviewer a další role. | Role musí být srozumitelné a auditovatelné. |
| `ref_PaceCategory` | C3 mapping, service portfolio. | PACE klasifikace nebo lokální portfolio logika. | Popsat metodiku použití. |

## Capability builder a spiral dashboardy

Capability builder je administrátorský prostor pro lokální úpravu schopností nad importovanou taxonomy. Používejte ho opatrně: změna domény, parenta nebo levelu se promítne do capability map, coverage, gaps, overlaps a C3 graphu.

| Prvek | Význam | Co ovlivní | Doporučení |
| --- | --- | --- | --- |
| Capability code / UUID | Identifikátor capability. | Mapování služeb a C3 detail. | Neměnit bez migrace vazeb. |
| Title | Název capability. | Mapy, search, coverage. | Udržovat srozumitelný i pro manažera. |
| Domain | Oblast schopnosti. | Filtry a graph segmentation. | Domény držet stabilní. |
| Level | Úroveň capability. | L1/L2/L3 mapy a reporting. | Mapování služeb typicky na L3. |
| Parent | Nadřazená capability. | Hierarchie a aggregation coverage. | Po změně ověřit mapu a graph. |
| Spiral membership | Vazba na FMN baseline. | Spiral dashboardy a coverage podle baseline. | Rozlišit aktivní a historické spirals. |
| Status | Stav capability v lokálním builderu. | Viditelnost a governance interpretace. | Neplést s lifecycle služby. |

## Admin import, logy a instalace

| Oblast | Co admin vidí | Co může změnit | Bezpečnostní poznámka |
| --- | --- | --- | --- |
| `/administration/import` | Batch review, raw relations, raw fields, status filters. | Reparse single/all raw relations. | Reparse mění data, ideálně po dry-run a záloze. |
| `/administration/import` | Server folder plan, spiral inference, blockers. | Commit non-blocking import run. | Folder path musí být důvěryhodný a dostupný backendu. |
| `/administration/logs` | Kdo, kdy a co změnil, s hodnotami před a po. | Nic, stránka je jen ke čtení. | Záznamy slouží jako důkaz. Z aplikace je nejde smazat. |
| `/administration/installation` | Install status, modules, repair, seed demo, summary. | Repair/seed/demo akce podle implementace. | Nespouštět v produkci bez zálohy a změnového okna. |

## Administrátorské scénáře

### Nový reviewer nevidí svoje úkoly

1. Otevřete `/administration/users` a najděte účet.
2. Zkontrolujte `email`, `display_name`, `is_active` a roli.
3. Ověřte, zda `governance_review.assigned_to` odpovídá e-mailu.
4. Pokud jde o AD účet, zkontrolujte `external_principal`.

### Import hlásí neznámý portfolio kód

1. V import review najděte `import_issue` a field_name.
2. Otevřete `/administration/catalogue-ref` a tab `ref_PortfolioGroup`.
3. Přidejte kód jen pokud je opravdu legitimní.
4. Spusťte dry-run znovu a zkontrolujte, že warning zmizel.

### Zapnutí SSO přes hlavičky

1. Nejprve nastavte reverse proxy tak, aby odstraňovala podvržené klientské hlavičky.
2. V `/administration/web` vyplňte SSO header keys.
3. Ověřte testovací AD účet s `external_principal`.
4. Zapněte `auth.sso.enabled` až po testu.
5. Nechte si jeden local admin recovery účet.

### Nová spiral baseline

1. V admin/C3 reference nebo capability builderu připravte spiral code, title a status.
2. Naimportujte C3/FMN data se správným `spiral_code`.
3. Ověřte `/spirals`, capability map a coverage.
4. Pokud se baseline má stát aktivní, proveďte aktivaci jako governance rozhodnutí.

## API a DB vazby

| API / DB | Použití | Co ukládá / vrací |
| --- | --- | --- |
| `GET/POST/PUT /api/v1/admin/users` | Správa uživatelů. | `platform.users`, audit log. |
| `GET/DELETE /api/v1/admin/groups` | Seznam a mazání skupin. | `app_group`. |
| `GET/PUT /api/v1/admin/groups/{id}` | Detail skupiny. | `app_group`. |
| `PUT /api/v1/admin/groups/{id}/permissions` | Permissions grid. | `app_group_permission`. |
| `GET/POST/DELETE /api/v1/admin/groups/{id}/members` | Členové skupiny. | app_user_group. |
| `GET/PUT /api/v1/admin/web-settings` | Web/SSO settings. | `platform.app_config`. |
| `GET/POST/PUT/DELETE /api/v1/ref/{table}` | Reference data editor. | `ref_*` tabulky. |
| `GET /api/v1/admin/logs` | Audit logy. | `platform.audit_log`. |
| `GET /api/v1/install/status`, `/summary`, `/repair`, `/seed-demo` | Installation admin. | `system_installation`, module tables, release metadata. |
| `GET /api/v1/import/review`, `/reparse-raw` | Admin import. | Import audit, raw relations, service_relation. |

## Časté chyby

| Chyba | Dopad | Správný postup |
| --- | --- | --- |
| Admin práva pro běžného editora. | Uživatel může změnit ref data, SSO nebo jiné účty. | Dát roli editor a skupinu se správou potřebných číselníků. |
| Mazání ref kódu používaného službami. | Historická data a filtry ztratí význam nebo vzniknou orphan hodnoty. | Hodnotu deaktivovat nebo migrovat služby před smazáním. |
| SSO bez ověřené proxy. | Riziko spoofingu identity. | Trusted headers smějí přicházet jen z důvěryhodné reverse proxy. |
| Neaktivní účet se maže místo deaktivace. | Ztráta auditní kontinuity. | Deaktivovat účet, nemazat auditní identitu. |
| Skupiny bez popisu. | Za půl roku nikdo neví, proč práva existují. | Vyplnit description a držet ownera skupiny. |
| Capability builder mění parenty bez kontroly grafu. | Rozbije coverage a mapy. | Po změně ověřit capability map, C3 graph a Service 360. |
| Repair/seed spuštěný v produkci bez zálohy. | Nečekaná změna dat. | Před systémovou akcí záloha a change window. |

## Vazby na další kapitoly

- **[01 Instalace](01-install.md)** — popisuje instalační wizard, admin bootstrap a moduly.
- **[04 Služby](04-services.md)** — ukazuje, kde se ref data používají v service editoru.
- **[05 Capabilities a C3](05-capabilities_c3.md)** — vysvětluje dopad C3 builderu, spiral a C3 ref dat.
- **[07 Import](07-import.md)** — navazuje na ref data, admin import a reparse.
- **[09 Uživatel](09-user.md)** — popisuje osobní profil, preference a dopad role na uživatele.
