# Capability management, C3 taxonomy a FMN spirals

Capability říká, jakou schopnost organizace potřebuje. C3 taxonomy říká, jak je schopnost strukturovaná v C3/FMN kontextu. Služba říká, jak je schopnost reálně poskytována, objednávána, podporována a governance řízena.

## Teoretický význam capability a C3

Capability je stabilní schopnost organizace: něco, co má organizace umět, udržovat a řídit. Není to konkrétní aplikace, dodavatel, server, URL ani ticket. Služba je provozní způsob, jak se hodnota capability poskytuje uživatelům. Aplikace, datové objekty, C3 služby a TINs jsou podpůrné architektonické prvky, které capability technicky umožňují.

V S3C Manageru je tato část důležitá proto, že vedení organizace nechce jen vědět, že existuje nějaká služba. Potřebuje vědět, jakou schopnost služba podporuje, zda je tato schopnost pokrytá dostatečně, zda není pokrytá duplicitně a zda má návaznost na C3/FMN taxonomii, spiral baseline a integrační prvky.

> **FMN/C3 souvislost:** FMN spiral slouží jako baseline interoperability a schopností. Capability coverage říká, zda je daná schopnost pokrytá službou, validovaným C3 mapováním a provozní připraveností. Pokud capability nemá službu, ownera, mapping nebo TIN, není to jen prázdné pole; je to governance riziko.

## Mapa vazeb

Stránka **Schopnosti a C3 → Mapa vazeb** ukazuje, které služby zajišťují které schopnosti. Měnit vazby smí editor a administrátor.

![Mapa vazeb: služby v krabicích schopností](../../../frontend/public/img/help/cs/service-map.webp)

- **Hlavní služba** schopnost zajišťuje. Každá služba má nejvýš jednu hlavní schopnost.
- **Podpůrná služba** k ní přispívá.
- **Nepokrytá** schopnost nemá hlavní službu. **Bez aktivní služby** znamená, že ji zajišťuje jen koncept, návrh nebo vyřazovaná služba.

### Jak změnit vazbu

1. V pohledu **Mapa** přetáhněte službu za úchyt ⠿ do jiné schopnosti. Nebo na službu ťukněte a pak ťukněte na cíl.
2. V pohledu **Plátno** natáhněte čáru z modrého bodu ke schopnosti. Ťuknutím na čáru změníte hlavní vazbu na podpůrnou a podpůrnou zrušíte.
3. Změny se sbírají v návrhu. **Zpět** vrátí poslední krok, **Zahodit** všechny, **Uložit** je zapíše najednou.

Aktivní služba musí mít hlavní schopnost s úplným popisem (aplikace, datový objekt a interakce). Jinou změnu mapa odmítne.

### Simulace výpadku

Na Plátně zvolte **Simulovat výpadek** a ťukněte na službu. Červeně uvidíte služby, které na ní povinně závisejí, a schopnosti, které vypadnou. Simulace nic nemění.

## Mentální model objektů

| Objekt | Co znamená | Co to není | Kde se používá |
| --- | --- | --- | --- |
| Capability | Schopnost, kterou má organizace mít. | Není to konkrétní aplikace, server ani organizační útvar. | `/capabilities`, coverage, gaps, detail služby. |
| C3 Capability | Capability v C3/FMN taxonomii s UUID, parentem, levelem a baseline kontextem. | Není to lokální volný text; je to řízený taxonomy prvek. | `/c3/{uuid}`, capability map, mapa schopností. |
| C3 Application | Aplikační prvek podporující C3 capability nebo TIN. | Není to služba katalogu; služba říká provozní poskytování. | `/c3/applications`, link panel, graph. |
| Data Object | Datový objekt používaný nebo produkovaný schopností. | Není to soubor nebo tabulka bez governance významu. | `/c3/data-objects`, impact a interoperability. |
| C3 Service | C3/FMN služba jako architektonický nebo interoperabilní prvek. | Není automaticky totéž jako service catalogue service. | `/c3/services`, C3 links, FMN mapping. |
| TIN | Technology Interaction Node nebo technologická interakce podle C3/FMN vazeb. | Není jen technická poznámka; ovlivňuje interoperabilitu. | `/c3/technology-interactions`, graph, gaps. |
| FMN Spiral | Baseline nebo iterace schopností a interoperabilních prvků. | Není lifecycle služby. Služba může být live a přesto mít nevalidní spiral mapping. | `/spirals`, capability map, coverage. |
| Service | Provozní služba v katalogu, která capability poskytuje nebo podporuje. | Není taxonomy prvek; má ownera, SLA, request model a support. | `/services/{id}`, mapping, readiness. |
| Mapping | Vazba mezi službou a C3/capability položkou. | Není popis; je to řízená evidence vztahu. | `service_c3_mapping`, Service editor, Coverage. |
| Coverage | Stav pokrytí capability službami a readiness signály. | Není počet služeb bez kontextu. Jedna slabá služba nemusí znamenat dobré pokrytí. | `/capabilities?view=coverage`. |
| Gap | Schopnost bez dostatečného pokrytí nebo bez potřebné evidence. | Není automaticky chyba aplikace; může jít o architektonickou realitu. | `/capabilities?view=gaps`. |
| Overlap | Schopnost pokrytá více službami bez jasného rozdělení odpovědnosti. | Není vždy špatně; může být záměrná redundance, pokud má decision. | `/capabilities?view=overlaps`. |

## Capabilities overview

Stránka `/capabilities` je vstupní bod pro architekta, service ownera a manažera. Nejde o editor jedné capability, ale o rozcestník: kolik máme capability, které jsou pokryté, kde jsou gaps, kde jsou overlaps a jak se capability vážou na FMN spirals.

| Prvek | Co ukazuje | Proč ho použít | Zdroj / vazba |
| --- | --- | --- | --- |
| KPI L3 capabilities | Počet detailních capability na úrovni L3 nebo srovnatelné pracovní úrovni. | L3 je obvykle nejpraktičtější úroveň pro mapování služeb. | `GET /api/v1/capabilities/lvl3`, `c3_taxonomy`. |
| KPI Mapped | Kolik capability má alespoň jednu službu nebo C3 mapping. | Ukazuje minimální pokrytí schopností. | `service_c3_mapping`. |
| KPI Gaps | Capability bez služby, bez primary mappingu nebo s readiness problémem. | Priority pro architekta a portfolio ownera. | `GET /api/v1/capabilities/gaps`. |
| KPI Overlaps | Capability pokryté více službami bez zřejmého rozlišení. | Hledání duplicit nebo záměrné redundance. | `GET /api/v1/capabilities/overlaps`. |
| Spiral entry | Vstup do FMN spiral pohledů. | Umožní číst capability podle baseline. | `/spirals`, `ref_spiral_baseline`. |
| Dashboard cards | Odkazy na coverage, gaps, overlaps, capability map a C3 list. | Uživatel nemusí znát technické route. | Lokální navigace. |
| Capability cards/list | Název, doména, spiral, status, mapped/unmapped stav a detail. | Rychlé rozhodnutí, zda otevřít detail nebo mapování. | `c3_taxonomy`, coverage views. |

## Coverage, gaps a overlaps

Coverage, gaps a overlaps jsou tři strany stejného problému. Coverage ukazuje běžný stav pokrytí. Gaps ukazují, co chybí. Overlaps ukazují, kde je pokrytí možná duplicitní nebo nejasné.

| Pole / filtr | Možnosti | Proč se používá | Co ovlivní |
| --- | --- | --- | --- |
| Spiral | All, Spiral 7, Spiral 6, Spiral 5, Spiral 4 nebo lokální baseline. | Oddělí aktivní baseline od historické nebo plánované. | Výběr capability v coverage/gap tabulce. |
| Domain | Capability doména nebo oblast. | Manažer/architekt často řeší jednu doménu, ne celý katalog. | Filtruje capability, KPI a grafy. |
| Readiness | All, ready, warning, blocked. | Ne každé pokrytí je použitelné. Ready znamená provozně čitelnější službu. | Ukazuje, kde mapping existuje, ale služba není připravená. |
| Lifecycle | draft, design, active, retiring, retired. | Pokrytí aktivní službou je silnější signál než mapování konceptu. | Pomáhá vyřadit plánované nebo retired služby z provozního pohledu. |
| Owner | Service owner nebo odpovědný tým. | Umožní poslat opravu správnému člověku. | Filtrování služeb a ownership gapů. |
| Search | Název capability, service ID, UUID, zkratka nebo synonymum. | Rychlé dohledání známého pojmu. | Lokální nebo server-side search podle stránky. |

| Sloupec výsledku | Co znamená | Proč je důležitý | Typická akce |
| --- | --- | --- | --- |
| Capability | Název a případně kód/UUID schopnosti. | Identifikuje, jakou schopnost řešíme. | Otevřít capability detail nebo C3 detail. |
| Spiral / baseline | FMN spiral, ve které capability existuje nebo je aktivní. | Rozlišuje aktuální, plánovanou a historickou baseline. | Porovnat s cílovou spiral organizace. |
| Coverage progress | Vizuální míra pokrytí službami. | Manažerská zkratka: zelená není jen “něco existuje”, ale “pokrytí je použitelné”. | U nízké hodnoty otevřít gaps. |
| Mapped services | Služby navázané na capability. | Ukazuje konkrétní provozní implementaci capability. | Otevřít detail služby nebo editor mappingu. |
| Primary mapping | Která služba je hlavní nebo preferovaná pro capability. | Bez primary mappingu vzniká nejasné vlastnictví. | Nastavit `is_primary` v service C3 mappingu. |
| Readiness badge | Ready, warning nebo blocked pro navázané služby. | Capability může být mapovaná, ale nepřipravená k provozu. | Otevřít readiness gate a service editor. |
| Recommended action | Návrh dalšího kroku. | Uživatel nemusí znát pravidla; dostane směr opravy. | Doplnit service mapping, ownera, SLA, TIN nebo zapsat decision. |

## Capability detail

Detail capability na `/capabilities/{slug}` slouží k přečtení jedné schopnosti v kontextu. V ideálním stavu je zde jasné, co capability znamená, do jaké domény a spiral patří, které služby ji podporují a jaké governance signály se k ní vážou.

| Pole / panel | Význam | Co ovlivní | Odkaz / vazba |
| --- | --- | --- | --- |
| Code / slug | URL-friendly identifikátor capability. | Stabilní odkaz do manuálů, reportů a komunikace. | `/capabilities/{slug}`. |
| Title | Název schopnosti. | Manažerská čitelnost a search. | `c3_taxonomy.title`. |
| Domain | Oblast capability. | Filtry, dashboardy a odpovědnost architekta. | C3 taxonomy nebo builder metadata. |
| Spiral | FMN spiral/baseline vazba. | Baseline reporting a coverage podle spiral. | `c3_entity_spiral_membership`, `ref_spiral_baseline`. |
| UUID | Technický identifikátor C3 položky. | Linkování, import reconcile a graph. | `/c3/{uuid}`. |
| Description | Popis smyslu capability. | Pomáhá ownerovi vybrat správnou službu pro mapping. | `description`, `revised_description`. |
| Mapped services | Služby pokrývající capability. | Základ service portfolio a impact pohledu. | `service_c3_mapping`. |
| Readiness | Stav provozní připravenosti pokrytí. | Ukazuje, zda je capability jen namapovaná, nebo reálně řízená. | Readiness summary služeb. |
| Governance history | Rozhodnutí, výjimky a review vztahující se ke capability nebo mapovaným službám. | Auditní transparentnost. | `governance_decision`. |

## C3 taxonomy list

Stránka `/c3/list` je pracovní seznam všech C3 taxonomy položek. Používá se hlavně pro hledání, kontrolu importu, ruční editaci a navigaci do detailu C3 entity. Administrátor zde vidí více technických sloupců než běžný uživatel.

| Filtr / ovládání | Možnosti | Proč se používá | Co ovlivní |
| --- | --- | --- | --- |
| Search | Text přes title, description, UUID, external_id, zkratky a synonyma. | Najde položku i podle neúplného názvu. | Výsledný list a počet řádků. |
| Exact search | Přesná shoda podle UUID, external_id nebo kódu. | Vhodné pro audit importu a dohledání z externí dokumentace. | Zúžení na konkrétní entitu. |
| Item type | Capability, application, data object, C3 service, TIN. | Každý typ má jinou logiku vazeb a editoru. | Filtr a cílová route detailu. |
| Status | Obsahový stav položky, například active, draft, deprecated, validated podle reference. | Pomáhá oddělit validované taxonomy položky od importovaných nebo historických. | Coverage a board interpretace. |
| Parent | UUID nebo kód nadřazené položky. | Omezí seznam na jednu větev taxonomy. | Hierarchie capability mapy. |
| Sort | Title, order number, status, item type, source. | Administrátor může kontrolovat pořadí a kvalitu importu. | Řazení tabulky. |

| Sloupec | Význam | Proč je důležitý | Vazba |
| --- | --- | --- | --- |
| External ID / page | ID z externí taxonomy nebo importního zdroje. | Reconcile při dalším importu a porovnání s FMN/C3 dokumentací. | `external_id`, `source_external_id`. |
| UUID | Stabilní identifikátor položky. | Bez UUID nelze spolehlivě linkovat služby a parent/child vztahy. | `uuid`. |
| Title | Název položky. | Hlavní čitelný identifikátor pro uživatele. | Detail a search. |
| Description | Lokální nebo importní popis. | Pomáhá rozhodnout, zda položka odpovídá hledané capability. | `description`, `source_description`. |
| Parent | Nadřazená C3 položka. | Určuje umístění ve stromu a capability mapě. | `parent_uuid`, `parent_code`. |
| Datasets | Raw dataset reference. | Ukazuje, odkud položka přišla a jaké datové zdroje jsou navázané. | `datasets_raw`. |
| Item type | Druh C3 entity. | Řídí detail, editaci a linkovací panel. | `item_type`. |
| Order | Pořadí ve stromu. | Důležité pro srovnatelný výstup s externí taxonomy. | `order_num`. |
| Item status | Obsahový stav položky. | Upozorní na draft, deprecated nebo nevalidované záznamy. | `item_status`. |
| Edit / Delete | Akce podle role. | Zápis je omezen na oprávněné uživatele, protože změna ovlivňuje graf a coverage. | Permission gate, audit. |

## Capability map a FMN spirals

Capability map zobrazuje C3 schopnosti jako hierarchii. Spiral pohled k tomu přidává baseline: co je v konkrétní FMN spiral, co je aktivní, co je historické a co ještě nemá pokrytí službou.

| Stránka / prvek | Význam | Proč se používá | API / DB |
| --- | --- | --- | --- |
| `/c3/capability-map-spiral7` | Capability mapa pro Spiral 7 nebo aktivní baseline. | Hlavní pracovní pohled na aktuální FMN kontext. | `GET /api/v1/taxonomy/c3/capability-map-spiral7`. |
| `/c3/capability-map-spiral6` | Capability mapa pro Spiral 6. | Porovnání s předchozí nebo alternativní baseline. | C3 taxonomy a spiral membership. |
| `/c3/capability-map` | Legacy/obecná mapa. | Kompatibilita se staršími odkazy. | Taxonomy read model. |
| Spiral switch | Přepíná baseline. | Uživatel chápe rozdíl mezi aktuální a historickou schopností. | `ref_spiral_baseline`. |
| Show unmapped | Zobrazí capability bez služby. | Nejdůležitější režim pro hledání gapů. | `service_c3_mapping`. |
| Node click | Vybere capability a zobrazí detail. | Mapu nelze jen prohlížet; má vést k opravě evidence. | `/c3/{uuid}` nebo detail panel. |
| Open C3 detail | Otevře plný C3 workspace. | Detailní editace a linkování se dělá v entity workspace. | `/c3/{uuid}`. |
| Filter graph/map | Omezí mapu na doménu, parenta nebo status. | Velká taxonomy je bez filtrů nečitelná. | Query parametry nebo lokální state. |
| Empty state | Ukáže, že mapa nemá data pro vybraný filtr. | Uživatel má dostat cestu: změnit filtr, importovat data, otevřít builder. | `/administration/c3-capability-builder`. |
| `/spirals` | Dashboard FMN spirals. | Baseline governance, coverage, active/inactive stav a reporting. | `GET /api/v1/taxonomy/spiral`. |

## C3 entity workspace

C3 entity workspace na `/c3/{uuid}` a `/c3/{uuid}/edit` je společný vzor pro capability, aplikace, datové objekty, C3 služby a TINs. Uživatel zde vidí detail, vazby, raw data a podle oprávnění také editor. Důležité pravidlo: raw pole pomáhají s auditem a importem, ale běžné governance vysvětlení má být v popisech a vazbách.

### Classification & hierarchy

Tato sekce říká, co položka je a kam patří ve stromu. Je to nejdůležitější část pro mapy a grafy.

| Pole | Význam | Co ovlivní | Validace / poznámka |
| --- | --- | --- | --- |
| `item_type` | Typ entity: capability, application, data object, C3 service nebo TIN. | Editor, link panel, list family a graph node kind. | Neměnit bez jasného důvodu; změna typu mění interpretaci vazeb. |
| `parent_uuid` | UUID nadřazené položky. | Capability map, breadcrumbs, aggregation a inheritance kontext. | Musí existovat. Parent nesmí vytvořit cyklus. |
| `parent_code` | Čitelný kód parenta. | Pomáhá uživateli ověřit, že vybral správnou větev. | Obvykle read-only odvozené pole. |
| `parent_title` | Název parenta. | Manažerská orientace ve stromu. | Read-only detail. |
| `level_num` | Úroveň ve stromu taxonomy. | Mapování L1/L2/L3 a coverage reporting. | Admin read-only nebo odvozené z parenta. |

### Identity

Identita rozhoduje o tom, jak se položka hledá, páruje s importy a zobrazuje v detailu služby, grafu i capability mapě.

| Pole | Význam | Co ovlivní | Validace / poznámka |
| --- | --- | --- | --- |
| `uuid` | Stabilní systémový identifikátor C3 položky. | Vazby na služby, parent/child, graph a API. | Read-only po vytvoření. |
| `title` | Hlavní název položky. | Search, mapy, grafy, detail a listy. | Povinné. Má být čitelné i bez znalosti zdroje. |
| `application` | Textové aplikační označení nebo zdrojový kontext. | Pomáhá rozlišit položky s podobným názvem. | Nepoužívat jako náhradu za C3 Application link. |
| `item_status` | Obsahový stav položky. | Filtrování, coverage interpretace a board signál. | Nezaměňovat s Mapa schopností governance state. |
| `external_id` | ID z externí taxonomy nebo importního zdroje. | Import reconcile, audit a porovnání baseline. | Měnit jen při opravě zdrojového mapování. |
| `source_external_id` | Původní external ID ze zdroje. | Audit původu a dohledání ve zdrojových datech. | Obvykle read-only. |
| `order_num` | Pořadí položky v taxonomy. | Řazení ve stromu, listu a exportu. | Číselné pole. |
| `abbreviation` | Zkratka položky. | Search, manuál, zobrazení v grafech. | Vyplnit u známých vojenských/procesních zkratek. |
| `synonym` | Alternativní název nebo lokální označení. | Pomáhá najít položku pod různými pojmy. | Nepsat sem dlouhý popis; od toho je description. |

### Description

Popisová sekce odděluje původní zdrojový text od lokální governance interpretace. To je důležité pro audit: zdroj se neztrácí, ale organizace si může doplnit vlastní srozumitelné vysvětlení.

| Pole | Význam | Co ovlivní | Validace / poznámka |
| --- | --- | --- | --- |
| `description` | Lokální popis položky. | Detail služby, search a rozhodování ownera. | Má vysvětlit účel bez kopírování celé taxonomy. |
| `source_description` | Původní popis ze zdroje/importu. | Audit a porovnání s FMN/C3 podkladem. | Nemazat kvůli lokální úpravě. |
| `revised_description` | Revidovaný governance popis. | Manažerská interpretace, interní vysvětlení a onboarding. | Použít pro zpřesnění bez ztráty source_description. |
| `revised` | Flag nebo poznámka, že položka byla lokálně upravena. | Audit lokálních zásahů do importované taxonomy. | Pomáhá reviewerovi poznat, že záznam už prošel lidskou kontrolou. |

### Source & quality

Tato sekce říká, odkud data přišla, jak jsou důvěryhodná a zda odpovídají baseline. V enterprise prostředí je důležité rozlišit ručně vytvořenou položku od importované a validované taxonomy.

| Pole | Význam | Co ovlivní | Validace / poznámka |
| --- | --- | --- | --- |
| `data_qualifier` | Kvalifikace dat, například source, derived, local, provisional. | Důvěryhodnost evidence a audit. | Používat konzistentní slovník. |
| `data_source` | Název zdroje dat. | Import traceability a provozní důvěra. | Například FMN source, ruční builder nebo lokální CSV. |
| `ss_overall_status` | Celkový stav vůči source/baseline. | FMN reporting a governance filtr. | Neplést s lifecycle služby. |
| `ss_baseline_status` | Stav vůči konkrétní spiral baseline. | Baseline coverage a spiral dashboard. | Důležité při porovnání Spiral 6 vs Spiral 7. |
| `synced_at` | Kdy byla položka naposledy synchronizována. | Staleness signál a import audit. | Read-only časový údaj. |
| `modification_date` | Datum změny ze zdroje nebo lokální změny. | Audit a porovnání změn mezi baseline. | Read-only nebo importně řízené pole. |

### Links & completeness

Link panel vysvětluje, čím je capability skutečně podpořena. Bez vazeb zůstává capability jen textem v taxonomy.

| Vazba | Co znamená | Co ovlivní | Typická oprava |
| --- | --- | --- | --- |
| Service mappings | Katalogové služby pokrývající capability. | Coverage, detail služby, gaps a overlaps. | Doplnit `service_c3_mapping` v service editoru. |
| Applications | Aplikace podporující capability. | Architektura, graph a impact. | Přidat C3 Application link. |
| Data objects | Data používaná nebo produkovaná capability. | Data impact a interoperability. | Přidat Data Object link s rolí. |
| C3 services | C3/FMN služby navázané na capability. | FMN service interoperability. | Přidat C3 Service link. |
| TINs | Technologické interakce nebo integrační body. | Ukazuje, zda capability má technickou interoperabilitu. | Doplnit TIN link nebo založit chybějící TIN. |

### Raw JSON / code editor

Raw pole slouží pro technická data, která se nedají hned převést na strukturovaný formulář. V aplikaci se zobrazují v tmavém code editoru, aby bylo jasné, že nejde o běžné business pole.

| Pole | Význam | Co ovlivní | Pravidlo použití |
| --- | --- | --- | --- |
| `script_raw` | Raw script nebo textový zdrojový zápis. | Import/export a hlubší audit. | Upravovat jen při znalosti zdrojového kontraktu. |
| `datasets_raw` | Raw dataset reference. | Data lineage a dohledání zdroje. | Pokud je to možné, důležité vazby převést na strukturované Data Object links. |
| `standards_raw` | Raw evidence standardů. | Compliance a FMN standard reference. | Nenahrazuje explicitní governance decision. |
| `references_raw` | Raw odkazy a reference. | Traceability na dokumenty. | Důležité URL dát i do operational/reference links, pokud je uživatel má používat. |
| `provenance_raw` | Raw původ dat. | Audit importu a důvěryhodnost. | Nepřepisovat kvůli zkrácení textu; patří sem stopa původu. |

## Capability link panel

Capability link panel je místo, kde se z abstraktní schopnosti stává propojený architektonický objekt. Každé přidání linku má význam pro graf, detail služby, impact analysis a readiness interpretaci.

| Link | Vstupní pole | Význam | API / DB dopad |
| --- | --- | --- | --- |
| Application link | `c3_application_id`, `link_role` | Aplikace capability podporuje, implementuje nebo používá. | `POST /api/v1/taxonomy/c3/{uuid}/links/app`, application link table. |
| Data object link | `c3_data_object_id`, `link_role` | Capability data používá, produkuje nebo vyžaduje. | `POST /api/v1/taxonomy/c3/{uuid}/links/data-object`. |
| TIN link | `c3_tin_id`, `link_role` | Capability závisí na technologické interakci nebo ji používá. | `POST /api/v1/taxonomy/c3/{uuid}/links/tin`. |
| C3 service link | `c3_service_id`, `link_role` | Capability je podporována C3/FMN službou. | `POST /api/v1/taxonomy/c3/{uuid}/links/c3-service`. |
| Service catalogue mapping | `service_id`, `mapping_type_code`, `is_primary` | Katalogová služba capability provozně poskytuje nebo podporuje. | `service_c3_mapping`, Service editor, coverage. |
| Link role | supports, implements, uses, depends_on, produces nebo lokální role. | Popisuje směr a význam vazby. | Bez role je vazba méně použitelná pro impact analysis. |

## C3 entity family stránky

C3 položky mají společný workspace pattern, ale jednotlivé family stránky pomáhají uživateli pracovat s konkrétním typem entity. Uživatel, který řeší aplikace, nemá být nucen filtrovat celý C3 list ručně.

| Family | Stránky | Hlavní pole | Kdy ji použít |
| --- | --- | --- | --- |
| C3 Applications | `/c3/applications`, `/c3/applications/{code}`, `/edit` | Application code, title, status, data_source, description, UUID, linked capability, linked TIN. | Když potřebujete zjistit, které aplikace podporují capability nebo TIN. |
| Data Objects | `/c3/data-objects`, `/c3/data-objects/{code}`, `/edit` | Data object code, title, status, description, metadata, UUID, linked capability. | Když řešíte datový dopad, interoperabilitu nebo chybějící datové vazby. |
| C3 Services | `/c3/services`, `/c3/services/{code}`, `/edit` | C3 service code, title, status, source, description, UUID, linked capability. | Když mapujete FMN/C3 službu k business službě nebo capability. |
| Technology Interactions / TINs | `/c3/technology-interactions`, `/c3/technology-interactions/{code}`, `/edit` | TIN code, title, interaction type, maturity/status, linked applications, services, data objects. | Když hledáte chybějící technologickou interakci nebo dopad integrace. |

## New C3 wizard

Wizard na `/administration/c3-capability-builder` je bezpečnější než okamžitá editace raw záznamu. Uživatel postupně vyplní identitu, typ, parenta, status, popisy a raw data. Cílem je založit C3 položku tak, aby šla hned dohledat, zařadit do stromu a později napojit na služby.

| Krok | Pole | Proč je povinné / důležité | Co se stane dál |
| --- | --- | --- | --- |
| Identity | `title`, `external_id`, `abbreviation`, `synonym` | Bez čitelné identity položku nikdo nenajde a import ji nepůjde spárovat. | Vznikne základní C3 záznam. |
| Classification | `item_type`, `parent_uuid` | Typ a parent určují editor, graf a capability mapu. | Položka se zařadí do taxonomy stromu. |
| Status & source | `item_status`, `data_source`, `data_qualifier` | Governance musí vědět, zda jde o validovanou nebo lokální/provizorní položku. | Budoucí import a review pozná původ záznamu. |
| Description | `description`, `source_description`, `revised_description` | Bez popisu je položka pro manažera i ownera nečitelná. | Detail a search se naplní srozumitelným textem. |
| Raw | `script_raw`, `datasets_raw`, `standards_raw`, `references_raw`, `provenance_raw` | Umožní uchovat technickou stopu zdroje. | Raw data se ukládají pro audit a importní návaznost. |
| Review | Souhrn zadaných údajů. | Uživatel si ověří, že typ, parent a identita dávají smysl. | Create vytvoří záznam a přesměruje na detail/editor. |

## Jak vytvořit a navázat capability krok za krokem

1. Nejprve ověřte, zda capability už neexistuje v `/c3/list` nebo capability mapě. Duplicitní capability vytváří špatné coverage i overlaps.
2. Pokud chybí, založte C3 položku přes `/administration/c3-capability-builder` nebo Capability builder v administraci.
3. Vyberte správný `item_type` a `parent_uuid`. Špatný parent znamená špatný strom, graf i reporting.
4. Doplňte popis tak, aby capability pochopil i service owner, který nezná FMN dokumentaci.
5. Otevřete service editor a přidejte service C3 mapping. Pokud služba capability primárně poskytuje, nastavte `is_primary`.
6. Doplňte podpůrné vazby na aplikace, data objects, C3 services a TINs v Capability link panelu.
7. Otevřete `/capabilities?view=coverage` a ověřte, zda capability přestala být gap.
8. Pokud je coverage záměrně duplicitní, zapište governance decision nebo vysvětlení, proč je překryv správný.
9. Při změně služby nebo capability spusťte impact analysis nebo mapa schopností a ověřte dopady.

## API a DB vazby

| API / tabulka | Kde se používá | Co vrací / ukládá | Proč je důležité |
| --- | --- | --- | --- |
| `GET /api/v1/capabilities/lvl3` | Capabilities overview a výběry capability. | L3 capability seznam. | Základní list schopností pro mapování služeb. |
| `GET /api/v1/capabilities/coverage` | Pokrytí schopností. | Capability, mapped services, readiness, progress. | Manažerské pokrytí schopností. |
| `GET /api/v1/capabilities/gaps` | Gaps stránka a cockpit. | Nepokryté nebo nedostatečně pokryté capability. | Prioritizace oprav a nových služeb. |
| `GET /api/v1/capabilities/overlaps` | Overlaps stránka. | Překryvy služeb nad capability. | Hledání duplicit, konsolidace nebo záměrné redundance. |
| `GET /api/v1/taxonomy/c3` | C3 list. | Filtrovaný taxonomy seznam. | Hlavní zdroj C3 evidence. |
| `GET /api/v1/taxonomy/c3/{uuid}` | C3 detail workspace. | Detail C3 položky včetně polí a vazeb. | Jeden objekt pravdy pro C3 entitu. |
| `POST /api/v1/taxonomy/c3` | New C3 wizard. | Vytvoření nové C3 položky. | Řízené rozšíření taxonomy. |
| `PATCH /api/v1/taxonomy/c3/{uuid}` | C3 editor. | Úprava identity, popisů, statusu, parenta a raw polí. | Auditovatelná správa C3 evidence. |
| `/api/v1/taxonomy/c3/{uuid}/links/*` | Capability link panel. | Vazby na aplikace, data objects, TINs a C3 services. | Bez vazeb není možné dělat impact a graph analýzu. |
| `GET /api/v1/taxonomy/c3-applications` | C3 Applications family. | Seznam aplikací. | Architektonická vrstva application supportu. |
| `GET /api/v1/taxonomy/c3-data-objects` | Data Objects family. | Seznam datových objektů. | Data impact a interoperability. |
| `GET /api/v1/taxonomy/c3-services` | C3 Services family. | Seznam C3 služeb. | FMN service mapping. |
| `GET /api/v1/taxonomy/c3-technology-interactions` | TIN family. | Seznam technologických interakcí. | Interoperability a integration impact. |
| `GET /api/v1/taxonomy/spiral` | Spiral dashboard. | Baseline, membership a coverage kontext. | FMN reporting. |
| `GET /api/v1/graph/c3-relations` | mapa schopností. | Nodes a edges pro C3 vztahy. | Impact a relationship analysis. |
| `c3_taxonomy` | C3 položky a capability strom. | UUID, parent, type, title, status, source a raw pole. | Základní DB objekt celé C3 části. |
| `c3_capability_builder` | Capability builder a lokální vrstvy. | Builder evidence, doplňkové capability metadata. | Umožní lokální správu nad importovanou taxonomy. |
| `ref_spiral_baseline` | Spiral reference. | Kódy a stavy baseline. | Řízený seznam FMN spirals. |
| `c3_entity_spiral_membership` | Vazba C3 entity na spiral. | Membership, active baseline a coverage po spiral. | Bez membership nejde číst FMN stav. |
| `service_c3_mapping` | Service editor, coverage a detail služby. | Vazba service → C3 capability, mapping type a primary flag. | Nejdůležitější vazba mezi katalogem služeb a capability řízením. |
| `c3_application`, `c3_data_object`, `c3_service`, `c3_technology_interaction` | C3 family stránky. | Specializované entity pro aplikace, data, C3 služby a TINs. | Podklad pro graph a impact analysis. |

## Readiness a governance dopady

| Signál | Co znamená | Proč je problém | Jak opravit |
| --- | --- | --- | --- |
| Missing primary mapping | Capability má více služeb nebo žádnou hlavní službu. | Není jasné, kdo capability primárně zajišťuje. | Nastavit `is_primary` nebo zapsat decision o záměrné redundanci. |
| Uncovered capability | Capability nemá navázanou službu. | Organizace má požadovanou schopnost bez provozního poskytování. | Namapovat službu, založit novou službu nebo schválit gap jako riziko. |
| Over-covered capability | Capability pokrývá více služeb bez vysvětlení. | Může znamenat duplicitu nákladů, nejasné vlastnictví nebo konfliktní request flow. | Konsolidovat služby nebo zapsat decision, proč je překryv záměrný. |
| Unvalidated C3 item | C3 položka má provizorní/draft status nebo slabý source qualifier. | Mapping může stát na nedůvěryhodné taxonomy položce. | Validovat položku, doplnit source, revised description a reviewer decision. |
| Missing TIN | Capability nemá technologickou interakci tam, kde je potřeba. | Interoperabilita není prokazatelná. | Doplnit TIN link nebo založit TIN záznam. |
| Missing data object | Capability má službu/aplikaci, ale nejasný datový vstup/výstup. | Data impact analysis bude neúplná. | Přidat Data Object link a roli produces/uses. |
| Stale spiral membership | Položka je navázaná na starou nebo neaktivní baseline. | Reporting může ukazovat historické schopnosti jako aktuální. | Ověřit `ref_spiral_baseline` a membership. |
| Service mapped but blocked | Capability má službu, ale služba neprošla readiness. | Coverage existuje na papíře, ale není provozně spolehlivá. | Opravit service readiness blockery v editoru. |

## Typické scénáře práce

### Manažer chce vědět, kde chybí služba

1. Otevře `/capabilities?view=gaps`.
2. Vybere spiral a doménu.
3. Seřadí podle kritičnosti nebo readiness dopadu.
4. Otevře capability detail a zkontroluje, zda opravdu chybí služba.
5. Rozhodne: založit službu, namapovat existující službu, nebo zapsat governance exception.

### Architekt ověřuje dopad změny C3 položky

1. Najde C3 položku v `/c3/list` nebo `/c3/capability-map-spiral7`.
2. Otevře detail a zkontroluje parent, service mappings a link panel.
3. V grafu zapne services, applications, data objects a TINs.
4. Podle vazeb rozhodne, které služby nebo týmy musí být součástí change review.

### Admin opravuje importovanou taxonomy

1. V C3 listu vyfiltruje problematický import podle source nebo statusu.
2. Otevře C3 editor.
3. Upraví pouze lokální pole, pokud nechce přepsat importní provenance.
4. Raw pole nechá jako auditní stopu nebo je upraví se znalostí importního kontraktu.
5. Ověří coverage a graph, zda se oprava propsala do vazeb.

### Service owner doplňuje mapping služby

1. Otevře službu v editoru.
2. Najde sekci C3 mapping.
3. Vybere správnou capability podle title, UUID, parenta a popisu.
4. Nastaví mapping type a primary flag.
5. Uloží draft a ověří readiness. Publish gate pustí službu dál jen při splněných pravidlech nebo výjimce.

## Časté chyby

| Chyba | Proč vzniká | Dopad | Správný postup |
| --- | --- | --- | --- |
| Založení nové capability místo nalezení existující. | Uživatel hledal jen přes přesný název, ne přes synonymum nebo UUID. | Vznikne duplicitní coverage a špatné overlaps. | Nejprve hledat v C3 listu, exact search i fuzzy search. |
| Mapování služby na příliš obecnou L1/L2 capability. | Uživatel nechce vybírat detailní položku. | Coverage vypadá dobře, ale manažersky nic neříká. | Mapovat primárně na nejnižší smysluplnou úroveň, obvykle L3. |
| Záměna C3 service za service catalogue service. | Obě položky obsahují slovo “service”. | Špatná očekávání v katalogu a request flow. | C3 service je architektonická/FMN položka, catalogue service je provozní služba. |
| Raw pole jako hlavní popis. | Admin importoval data a nedoplnil business text. | Manažer ani owner nepochopí význam capability. | Doplnit description nebo revised_description. |
| Vazba bez role. | Uživatel přidal link, ale neřekl proč. | Impact analysis neví, zda jde o support, dependency, produkci dat nebo spotřebu. | Vždy doplnit `link_role`. |
| Coverage ignoruje readiness. | Uživatel počítá jen počet mapovaných služeb. | Capability vypadá pokrytá, ale služba nemá ownera, SLA nebo request model. | Číst coverage společně s readiness badge. |
| Overlaps se mažou bez decision. | Tým se snaží rychle “uklidit” tabulku. | Ztratí se informace o záměrné redundanci nebo přechodném stavu. | Nejdřív zapsat governance decision, potom měnit mapping. |
| Parent se mění bez kontroly grafu. | Admin opravuje strom izolovaně. | Mění se mapa, coverage aggregation a links. | Po změně parenta ověřit capability map a mapa schopností. |
| Spiral se čte jako lifecycle služby. | Obě hodnoty vypadají jako stav. | Manažer může špatně vyhodnotit aktuálnost služby. | Spiral je baseline taxonomy, lifecycle je workflow služby. |
| Chybějící TIN se ignoruje. | Capability má službu, takže se zdá pokrytá. | Interoperabilita nebo integrační dopad není prokazatelný. | U technických capability kontrolovat TIN vazby v graphu. |

## Vazby na další kapitoly

- **[04 Služby](04-services.md)** — vysvětluje, kde se v service editoru nastavuje C3 mapping a proč ovlivňuje readiness.
- **[06 Governance](06-governance.md)** — popisuje review, decisions a výjimky, které se používají i pro gaps a overlaps.
- **[07 Import](07-import.md)** — vysvětluje, jak se C3/FMN taxonomy dostává do databáze a proč je dry-run důležitý.
- **[08 Administrace](08-admin.md)** — popisuje Capability builder, reference data, spirals a administrátorské opravy taxonomy.
- **[10 Analýzy](10-analysis.md)** — navazuje grafy, impact analysis, workflow board a hledání chybějících TIN nebo služeb.
- **[11 API](11-api.md)** — obsahuje podrobné API kontrakty pro C3, capabilities, graph a import.
