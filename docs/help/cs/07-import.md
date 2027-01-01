# Import dat, dry-run, validace a audit

Import slouží k naplnění katalogu služeb, C3 taxonomy, capability builderu a FMN spiral dat z externích zdrojů. Každý import musí projít parsingem, normalizací, řešením referencí, dry-run kontrolou a auditovatelným commitem.

## Teorie importního procesu

Import není jen upload souboru. Je to řízený ETL proces: parse → normalize → taxonomy resolve → dry-run → validate → upsert → audit → review. Dry-run má běžet server-side, protože pouze server zná databázi, referenční integritu, existující služby, C3 UUID, duplicate rules, importní hash a pravidla pro stub služby.

S3C Manager má importní část navrženou tak, aby zdrojová data nepoškodila governance model. Neznámý číselník nemá potichu vytvořit špatnou hodnotu, chybějící service ID nemá založit nečitelnou službu a C3/FMN import musí být dohledatelný podle spiral baseline a zdrojového souboru.

> **Procesní vazba:** Import podporuje ITIL information and technology dimension, service catalogue management, service configuration management, knowledge management a continual improvement. TOGAF/ArchiMate kontext je důležitý u XML/EA importů: modelovací zdroj se převádí do governance evidence, ne do plnohodnotného EA repository.

## Vazba na rámce a standardy

| Rámec | Jak souvisí s importem | Co z toho plyne pro uživatele | Odkaz |
| --- | --- | --- | --- |
| ITIL 4 | Data o službách musí podporovat hodnotu, governance, service value chain a continual improvement. | Import není jednorázové nalití dat; po importu se řeší readiness, owner, SLA a requestability. | [PeopleCert ITIL 4 Foundation](https://www.peoplecert.org/products/ITIL-4/itil-4-foundation) |
| TOGAF | Architektonická data mají být konzistentní, dohledatelná a komunikovatelná mezi stakeholdery. | Capability/C3 import musí držet parent/child, UUID, popisy a baseline kontext. | [The Open Group TOGAF Standard](https://publications.opengroup.org/standards/togaf) |
| ArchiMate | Otevřený jazyk pro popis vazeb mezi business, aplikacemi, daty a technologií. | ArchiMate XML se importuje jako evidence, která se má po importu ověřit v C3 graphu. | [The Open Group ArchiMate Standard](https://publications.opengroup.org/standards/archimate) |
| NATO FMN | FMN spojuje lidi, procesy a technologie v řízených mission network baseline. | C3/FMN import musí mít správnou spiral a zachovat provenance. | [NATO FMN public portal](https://coi.nato.int/FMNPublic/SitePages/Home.aspx) |

## Route mapa importu

| Route | Účel | Zapisuje data? | Kdy ji použít |
| --- | --- | --- | --- |
| `/import` | Import review pro běžnou kontrolu importů, stub služeb, import quality report a poslední C3 importy. | Ne. | Po každém importu nebo před governance kontrolou. |
| `/import/upload` | Upload jednoho souboru do Service Catalogue, C3, FMN nebo builder targetu. | Ano, po commit/import akci. | Když máte konkrétní CSV/JSON/XLSX/XML soubor. |
| `/administration/import` | Admin audit importů, raw relations a reparse. | Ano, reparse mění vztahová data. | Když import proběhl, ale relationships/raw fields potřebují opravu. |
| `/administration/installation` | Instalační seed/demo/import workflow. | Ano. | Jen při instalaci, obnově nebo demo seeding. |

## Import workspace: kroky procesu

| Krok | Co se děje | Co kontrolovat | Co se stane při chybě |
| --- | --- | --- | --- |
| Profile | Uživatel vybírá importní profil nebo target. | Zda importujete service catalogue, C3 taxonomy, applications, data objects, services, TINs, capability builder nebo ArchiMate. | Špatný target způsobí špatné mapování sloupců. |
| Upload | Nahrání souboru nebo výběr serverové složky. | Příponu, encoding, delimiter, velikost souboru a citlivost dat. | Frontend odmítne nepodporovaný formát, server odmítne nečitelný payload. |
| Dry run | Server parsuje a validuje bez zápisu. | Row count, unresolved refs, duplicate keys, missing required columns, blockers. | Dry-run vrátí report; DB se nemění. |
| Validate | Uživatel čte report a rozhoduje, zda lze pokračovat. | Zda chyby nejsou blokující a zda warnings dávají smysl. | Blockery vyřešit ve zdrojovém souboru, ref data nebo targetu. |
| Commit | Server provede insert/update/upsert a zapíše audit. | Že commit odpovídá stejnému souboru jako dry-run. | Chyby jdou do import_issue a batch summary. |
| Review | Kontrola výsledku v `/import`, readiness, C3 mapách a service listu. | Stub services, import quality report, coverage, readiness blockery. | Opravit data, reparse raw nebo spustit nový import. |

## Podporované formáty a targety

| Target | Formáty | Endpoint | Co vyžaduje |
| --- | --- | --- | --- |
| Service Catalogue S3C | CSV, JSON | `/api/v1/import/services/csv`, `/api/v1/import/services` | Stabilní `service_id`, `title`, ref kódy. |
| National CSV | CSV | Profil podle konfigurace. | Sloupce mapované do kanonických service polí. |
| C3 Taxonomy | CSV, JSON, XLSX | `/api/v1/taxonomy/c3/csv`, `/sync`, `/api/v1/taxonomy/c3/xlsx` | UUID, title, parent, item_type, spiral. |
| C3 Applications | CSV, JSON | `/api/v1/taxonomy/c3-applications/csv`, `/sync` | Kód aplikace, title, status, source. |
| C3 Data Objects | CSV, JSON | `/api/v1/taxonomy/c3-data-objects/csv`, `/sync` | Kód objektu, title, description, status. |
| C3 Services | CSV, JSON | `/api/v1/taxonomy/c3-services/csv`, `/sync` | C3 service code, title, status, source. |
| Technology Interactions / TINs | CSV, JSON | `/api/v1/taxonomy/c3-technology-interactions/csv`, `/sync` | TIN code, title, linked apps/data/services podle zdroje. |
| Capability Builder | CSV, JSON | Builder import endpoint podle konfigurace. | Capability level, domain, parent, spiral mapping. |
| FMN ArchiMate | XML, XLSX | `/api/v1/taxonomy/c3/{target}/xml-archimate`, `/api/v1/taxonomy/c3/xlsx?target_key=...` | Správný target key, XML elementy, property refs, spiral baseline. |

## CSV import služeb: sloupce

| Sloupec | Povinnost | Význam | Co ovlivní |
| --- | --- | --- | --- |
| `service_id` | Povinný | Unikátní business identifikátor služby. | Upsert, URL, relations, audit. Bez něj nelze poznat insert/update. |
| `title` | Povinný | Název služby. | Katalog, search, detail služby, reviews. |
| `service_type_code` | Doporučený | Typ služby, například CF, ES, SS. | Filtry, reporting, new service validation. |
| `service_status_code` | Doporučený | Stav služby: active, planned, retired, deprecated. Převede se na stav životního cyklu. | List, lifecycle mapping, visibility. |
| `short_description` | Doporučený | Krátký popis služby. | Manažerská čitelnost a search. |
| `business_summary` | Doporučený | Business shrnutí pro katalog. | Přehled v detailu služby. |
| `consumer_value` | Doporučený | Hodnota pro konzumenta. | Katalogový detail a request rozhodování. |
| `portfolio_group_code` | Doporučený | Portfolio skupina. | Portfolio dashboard a governance reporting. |
| `global_service_group_code` | Doporučený | Globální skupina služby. | Ref table resolution; neznámý kód vytvoří warning. |
| `service_line_code` | Volitelný | Service line nebo delivery oblast. | Owner load, reporting, service classification. |
| `organizational_element_code` | Volitelný | Organizační prvek. | Reporting odpovědnosti. |
| `service_owner` | Doporučený | Vlastník služby. | Readiness, owner load, Moje úkoly. |
| `service_owner_email` | Doporučený | E-mail vlastníka. | Přiřazování review, osobní fronty, personalizace. |
| `service_url` | Volitelný | Externí URL služby. | Operational link nebo reference; musí být validní URL. |
| `requestable` | Volitelný | Zda lze službu požádat. | Publish gate vyžaduje request channel/default offering. |
| `request_channel_url` | Podmíněný | URL requestu pro requestable službu. | Konzument a readiness gate. |
| `sla_availability` | Volitelný | Dostupnost služby. | SLA readiness a detail služby. |
| `source_local_id`, `source_sp_id`, `source_etag` | Volitelný | Provenance externího zdroje. | Reconcile budoucích importů a audit. |

## JSON import služeb

JSON import je vhodný, když zdrojový systém umí exportovat strukturovaná data včetně offerings, legacy variant evidence a relationships. Import engine podporuje některé aliasy jako `serviceId` pro `service_id` nebo `status` pro `service_status_code`.

| Objekt | Typická pole | Proč existuje | Dopad |
| --- | --- | --- | --- |
| `items[]` | `service_id`, `title`, `serviceType`, `status`, popisy. | Vlastní služby. | Upsert do service_catalog. |
| `items[].legacy variant evidences[]` | `service_unit`, `service_rate_eur`, `billing_period_code`. | Historická variantní evidence ze starších zdrojů. | Offering evidence readiness. |
| `relations[]` | `from_service_id`, `to_service_id`, `relation_type_code`. | Závislosti mezi službami. | Service graph, impact analysis. |
| `source_name` | Název zdroje. | Audit importu. | import_batch, import quality report. |

## C3 a FMN importní pole

| Pole | Význam | Proč je důležité | Kam se promítá |
| --- | --- | --- | --- |
| `uuid` | Stabilní identifikátor C3 položky. | Bez UUID nelze spolehlivě navázat parent, služby a graph. | C3 detail, C3 graph, service_c3_mapping. |
| `title` | Název C3 položky. | Čitelnost mapy a search. | C3 list, maps, graph. |
| `parent_uuid` / `parent_id` | Nadřazená položka. | Strom capability a agregace coverage. | Capability map. |
| `level` / `level_num` | Úroveň ve stromu. | L1/L2/L3 mapování a reporting. | Capability overview. |
| `item_type` | Capability, application, data object, C3 service, TIN. | Řídí family workspace a graph node type. | C3 entity routes. |
| `external_id` | ID ze zdrojové taxonomy. | Reconcile a audit. | Import review, exact search. |
| `source_external_id` | Původní externí ID. | Traceability k FMN/EA zdroji. | C3 detail. |
| `data_source`, `data_qualifier` | Původ a kvalita dat. | Rozlišení importovaného, lokálního a provizorního záznamu. | Governance status, C3 editor. |
| `ss_overall_status`, `ss_baseline_status` | Stav vůči source/baseline. | FMN spiral reporting. | Spirals, Mapa schopností. |
| `spiral_code` | Spiral baseline importu. | Rozlišení aktivní a historické baseline. | ref_spiral_baseline, spiral membership. |
| `script_raw`, `datasets_raw`, `standards_raw`, `references_raw`, `provenance_raw` | Raw importní evidence. | Audit a dohledání zdroje. | C3 entity workspace dark code editor. |

## ArchiMate XML mapping

| ArchiMate element / property | Target key | C3 pole | Poznámka |
| --- | --- | --- | --- |
| `BusinessProcess` | `business-processes` | item_type `BP` | Business procesy se importují jako C3/capability evidence, ne jako BPM workflow engine. |
| `BusinessRole` | `business-roles` | item_type `BR` | Role v architektonickém modelu, ne aplikační RBAC role. |
| `TechnologyService` | `coi-services`, `communications-services`, `core-services` | item_type `CI`, `CO`, `CR` | Target určuje typ C3 služby. |
| `ApplicationService` | `user-applications` | item_type `UA` | Aplikační service evidence. |
| `element@identifier` / `propid-40` | libovolný ArchiMate target | `uuid` | Stabilní identita importovaného prvku. |
| `name xml:lang="en"` | libovolný target | `title` | Hlavní název entity. |
| `documentation xml:lang="en"` | libovolný target | `description` | Popis entity. |
| `propid-45` | libovolný target | `references_raw`, segment URL jako `external_id` | Reference na zdrojový model. |
| `propid-50` | libovolný target | `source_external_id` | Původní externí ID. |
| `propid-25` | libovolný target | `provenance_raw` | Původ dat. |
| `propid-30` | libovolný target | `data_qualifier` | Kvalifikace dat. |

## Dry-run report

| Prvek reportu | Co znamená | Kdy blokuje commit | Jak opravit |
| --- | --- | --- | --- |
| Parsed rows | Počet řádků nebo objektů, které parser přečetl. | Když je 0 nebo výrazně nesedí s očekáváním. | Zkontrolovat delimiter, sheet, encoding, target. |
| Insert / update plan | Kolik záznamů vznikne nebo se změní. | Když update plán nečekaně přepisuje velký počet záznamů. | Ověřit service_id/uuid/external_id. |
| Warnings | Neznámé ref kódy, nepodporované sloupce, neúplné vazby. | Obvykle neblokují, ale snižují kvalitu. | Doplnit reference data nebo opravit sloupce. |
| Errors | Chybějící povinné pole, neparsovatelný formát, neplatný target. | Ano. | Opravit zdroj nebo target config. |
| Unresolved refs | Ref kódy nebo UUID, které server nenašel. | Podle typu. C3 parent obvykle silnější problém než volitelný ref. | Naimportovat parent/ref data nebo opravit hodnotu. |
| Stub candidates | Služby, které mohou vzniknout jen jako external_reference stub. | Pokud stuby nejsou v daném procesu povolené. | Doplnit plný záznam služby nebo vypnout/vyřešit stub source. |
| Download preflight JSON | Stažení reportu. | Ne. | Použít jako přílohu k review nebo chybovému hlášení. |

## Import Review

Stránka `/import` je read-only kontrolní panel. Je určena pro běžného editora nebo ownera, který chce pochopit, co se po importu stalo. Technické opravy raw relations a reparse patří do `/administration/import`.

| Prvek | Co ukazuje | Proč je důležitý | Kam vede |
| --- | --- | --- | --- |
| Import profile select | Filtr batchů podle profilu. | Oddělí service import od C3 nebo FMN importů. | Batch list. |
| Jen stuby | Filtr auto-created stub services. | Stuby jsou nedokončené záznamy, které musí někdo doplnit. | `/services/{service_id}`. |
| Batch list | Soubor, čas, status, počty OK/warn/error. | Auditní přehled importů. | Batch detail. |
| Batch detail | Řádky, chyby, warnings, import_issue. | Umožní dohledat konkrétní řádek a pole. | Service detail, admin import. |
| Import quality report | Počty itemů, legacy variants, relations, missing targets, stubs, unresolved refs. | Kontrola datového kontraktu se zdrojem. | Oprava zdrojového souboru nebo reference data. |
| Latest C3 imports | Poslední C3/FMN import run. | Ověření, zda C3 mapy pracují s novými daty. | C3 list, capability map, admin import. |
| Export bundle / manifest | Stažení auditního/exportního výstupu. | Podklad pro kontrolu mimo aplikaci. | `/api/v1/export/bundle`, `/api/v1/export/manifest`. |

## Admin Import a reparse

Admin import na `/administration/import` je hlubší kontrola. Používá se, když běžný import review nestačí: raw relations se nepřevádějí, raw fields nejsou správně interpretované nebo je potřeba provést reparse bez ručního zásahu do databáze.

| Prvek | Význam | Co ovlivní | Riziko |
| --- | --- | --- | --- |
| Status filter | all, ok, warn, error. | Zúží import review na problémové batch/row záznamy. | Filtr nesmí nahradit čtení detailu chyby. |
| Batches tab | Historie změn importů a jejich detail. | Audit a dohledání chyb. | Staré batch záznamy mohou být archivované podle retention. |
| Raw relace | Nezpracované relationship řádky. | Po reparse mohou vzniknout nebo změnit service_relation. | Reparse mění data, proto vyžaduje admin/edit oprávnění. |
| Raw fields per služba | Importní raw field evidence pro konkrétní service ID. | Pomáhá zjistit, proč se pole nezobrazilo ve structured editoru. | Ne vše raw má být automaticky převáděno. |
| Reparse single row | Přeparsuje jeden raw relation záznam. | Bezpečnější oprava než reparse all. | Použít při cílené opravě. |
| Reparse all | Přeparsuje více raw relations. | Hromadná oprava vztahových dat. | Používat po kontrole a ideálně po záloze. |

## Importní audit a retention

| Objekt | Co drží | Proč je důležitý | Typický problém |
| --- | --- | --- | --- |
| `import_batch` | Soubor, uživatel, parser version, hash, row_count, ok/warn/error count, notes. | Hlavní auditní záznam importu. | Bez batch ID se těžko hledá chyba. |
| `import_row` | Řádek, service_id, raw_json, status. | Dohledání konkrétního řádku. | Chyba na řádku může být jen warning, ne fatal error. |
| `import_issue` | Severity, issue_code, field_name, raw_value, message, resolved. | Vysvětluje, co se stalo a proč. | Ignorované warnings se projeví jako readiness problémy. |
| `import_contract_report` | Kontrakt, counts, unresolved refs, missing targets, stubs. | Kontrola kvality zdrojového kontraktu. | Zdrojový systém mění sloupce bez domluvy. |
| `service_relation_raw` | Raw relationships k reparse. | Umožňuje opravit vztahy po importu bez ruční DB změny. | Nejednoznačné target služby. |
| `audit_retention_policy` | Retention a archive pravidla pro import/graph audit. | Produkční provoz nemůže držet audit nekonečně bez politiky. | Staré záznamy mohou být archivované. |

## Co dělat po importu

1. Otevřete `/import` a vyberte poslední batch.
2. Zkontrolujte počty inserted, updated, failed, warnings a import quality report.
3. Pokud vznikly stub služby, otevřete jejich detail a doplňte je v editoru.
4. Otevřete `/services/list` a ověřte, že služby mají správný status, typ a portfolio.
5. Otevřete `/operations/readiness` a zkontrolujte nové blockery.
6. U C3/FMN importu otevřete `/c3/list`, capability map, `/capabilities?view=coverage` a `/c3/capability-map-spiral7`.
7. Pokud se import dotýká kritických služeb, zapište decision nebo otevřete governance review.

## Časté chyby

| Chyba | Dopad | Správný postup |
| --- | --- | --- |
| Commit bez dry-run. | Chyby se zjistí až po zápisu a opravují se hůř. | Vždy spustit preflight dry-run a uložit report u větších importů. |
| Nový service_id pro existující službu. | Vznikne duplicita místo update. | Udržovat stabilní service_id v externím zdroji. |
| Neznámé reference se ignorují. | Portfolio/type/status se uloží jako null nebo warning a readiness se zhorší. | Před importem doplnit reference data nebo opravit kódy. |
| Špatná spiral baseline. | Capability map a coverage budou ukazovat data v nesprávném FMN kontextu. | Ověřit selectedSpiral a active baseline před commitem. |
| Raw pole se bere jako plnohodnotná governance evidence. | Manažer nerozumí službě nebo capability. | Po importu převést důležité raw informace do strukturovaných polí. |
| Stub služby zůstanou v katalogu bez doplnění. | Impact graph má uzly, které nejsou reálné služby. | Pravidelně filtrovat “Jen stuby” a doplňovat/rušit je. |
| Reparse all bez kontroly. | Může změnit větší množství relationships. | Nejdřív reparse single row, pak reparse all až po kontrole a záloze. |

## Kdo smí importovat

Editor a administrátor. Uživatel, kterému skupina omezuje viditelné nebo upravitelné údaje, importovat nemůže.

## Vazby na další kapitoly

- **[04 Služby](04-services.md)** — vysvětluje, jak doplnit importované nebo stub služby v editoru.
- **[05 Capabilities a C3](05-capabilities_c3.md)** — ukazuje, jak se C3 import projeví v maps, graphu a coverage.
- **[06 Governance](06-governance.md)** — navazuje readiness, reviews a decisions po importu.
- **[08 Administrace](08-admin.md)** — popisuje reference data, admin import, bulk folder a installation import.
- **[11 API](11-api.md)** — obsahuje importní endpointy a parametry pro automatizace.
