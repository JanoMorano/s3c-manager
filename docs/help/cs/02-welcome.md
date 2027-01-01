# Co je S3C Manager a kde patří v enterprise prostředí

S3C Manager je governance a rozhodovací cockpit nad službami, schopnostmi, C3/FMN vazbami a provozní připraveností. Není to ticketovací systém, monitoring, plná CMDB ani náhrada Enterprise Architecture repository.

## Krátká definice

> **S3C Manager je lehký, self-hosted governance a rozhodovací cockpit nad službami, schopnostmi, C3/FMN vazbami, readiness, odpovědnostmi a rozhodnutími.** Je určený pro organizace, které potřebují chápat, spravovat a schvalovat služby v kontextu capability, architektury, provozní připravenosti a dopadů změn, ale nechtějí kvůli tomu zavádět těžkou enterprise platformu.

Aplikace tvoří mezivrstvu mezi manažerským řízením služby, architekturou, ITSM a projektovým řízením. Service owner zde drží službu v použitelné a auditovatelné podobě. Architekt mapuje službu na capability, C3 entity a FMN spiral kontext. Reviewer posuzuje připravenost a manažer vidí vazby, rizika a dopady bez čtení technických tabulek.

## Co aplikace je a co není

### Je to governance cockpit

Soustředí se na připravenost, vlastnictví, coverage, rozhodnutí, výjimky, dopady a auditní stopu.

### Je to service catalogue

Drží služby, offeringy, SLA/support informace, requestability, lifecycle, portfolia a vztahy na jiné služby.

### Je to capability a C3/FMNs cockpit

Pomáhá zjistit, jak služba podporuje schopnosti, C3 prvky, aplikace, data, TIN a FMN spiral baseline.

### Není to ticketing ani monitoring

Neřeší incidenty, problem management, monitoring metriky ani frontu servisních požadavků jako primární workflow.

### Není to plná CMDB

Nedělá autodiscovery, reconciliation, evidenci všech CI ani detailní provozní inventory hardware a assetů.

### Není to EA modelovací repository

Nenahrazuje ArchiMate modeler. Používá architektonické pojmy prakticky: pro coverage, vazby, dopady a rozhodnutí.

## Teoretické zařazení

> **ITIL pohled:** S3C Manager podporuje service portfolio management, service catalogue management, service level management, service validation, change enablement, release/transition přípravu a continual improvement. Ticketing, incident management a monitoring ponechává specializovaným nástrojům.

> **TOGAF, ArchiMate a FMN pohled:** Aplikace nepředstírá, že je plnohodnotný modelovací nástroj. Capability, service relation, C3 taxonomy a FMN Spiral používá jako čitelný governance jazyk, který propojuje službu, schopnost, aplikaci, data, TIN, rozhodnutí a provozní připravenost.

| Vrstva řízení | Jak ji S3C Manager používá | Typický výstup | Co zůstává mimo S3C Manager |
| --- | --- | --- | --- |
| ITSM | Evidence katalogu, vlastníků, SLA/support modelu, requestability, readiness a review. | Publikovatelná služba, blokery, review a rozhodnutí. | Incidenty, problems, request fulfilment, monitoring událostí. |
| Enterprise Architecture | Capability map, aplikační a servisní vazby, impact thinking, portfolio alignment. | Coverage, gaps, overlaps, dependency map, konsolidační signály. | Plné ArchiMate modelování, diagram layout, repository všech artefaktů. |
| C3/FMN | Taxonomy, C3 capabilities, C3 services, user applications, data objects, TINs a spiral baseline. | FMN/C3 coverage, mapování služby na schopnost, chybějící vazby. | Autoritativní NATO/FMN dokumentace, operační C2 systémy. |
| Projektové řízení | Podklady pro rozhodnutí, readiness gate, due dates, ownership a dopad změny. | Co je potřeba doplnit před schválením, publikací nebo změnou. | Gantt, capacity plán projektů, rozpočtový workflow, sprint backlog. |
| Management služby | Viditelné portfolio, lifecycle, kritičnost, výjimky, rozhodnutí a accountability. | Manažerský kontext: kdo odpovídá, co chybí, co hrozí, co se změnilo. | Finanční účetnictví, procurement, billing engine. |

## Nejlepší použití

Aplikace dává největší smysl tam, kde služba není jen řádek v tabulce, ale řízený objekt s vlastníkem, konzumenty, podporou, capability mappingem, změnovými dopady a governance rozhodnutími. Typicky jde o prostředí, kde už existují služby v Excelu, ITSM, CMDB, EA modelu nebo lokální dokumentaci, ale chybí jednotný cockpit pro rozhodování.

| Otázka organizace | Kde ji uživatel řeší | Jaký signál dostane | Co má udělat dál |
| --- | --- | --- | --- |
| Jaké služby máme a kdo za ně odpovídá? | Service list, detail služby, Owner load. | Služby bez vlastníka, přetížení ownerů, nejasná accountability. | Doplnit service ownera, managera, stewarda nebo reviewer assignment. |
| Jaké schopnosti, C3 prvky, aplikace, data a procesy služba podporuje? | Detail služby, Capability map, C3 entity workspace, Graf vazeb. | Capability coverage, chybějící primary mapping, vazby na data/application/TIN. | Doplnit capability/C3 mapping a ověřit, zda služba skutečně schopnost realizuje. |
| Je služba připravená k publikaci, provozu, změně nebo vyřazení? | Readiness gate, Service editor, Reviews, stav služby. | Blocker, warning, pass, výjimka nebo review due. | Vyřešit blocker, požádat o review nebo zdůvodnit time-bound exception. |
| Kde máme mezery v pokrytí schopností? | Capability gaps, Pokrytí schopností, Mapa schopností. | Capability bez služby, nevalidované mapování, nepokrytý FMN spiral kontext. | Navrhnout novou službu, doplnit mapping nebo otevřít architektonické rozhodnutí. |
| Kde máme duplicity nebo překryvy služeb? | Capability overlaps, Portfolio detail. | Více služeb podporuje stejnou capability stejným způsobem. | Rozhodnout, zda jde o záměrnou redundanci, konsolidaci nebo architektonický dluh. |
| Co se rozbije, když změním službu, capability nebo C3 prvek? | Impact analysis, Service graph, Vazby. | Upstream/downstream dopady, dotčené služby, capability, C3 entity a data objects. | Použít výsledek jako vstup pro change enablement nebo release decision. |
| Jaké rozhodnutí, výjimka nebo schválení k tomu existuje? | Decision log, Reviews, Readiness exceptions. | Approve, reject, defer, rationale, actor, datum, evidence. | Vysvětlit auditovi nebo managementu, proč stav existuje a kdo ho schválil. |
| Co má administrátor doplnit, aby tomu rozuměl i manažer? | Připravenost a detail služby. | Srozumitelný popis: co chybí, proč je to problém a jak to opravit. | Doplnit pole nebo referenční text tak, aby karta služby nebyla technická hádanka. |

## Procesní místo v organizaci

S3C Manager nejlépe zapadá do procesu řízení služby od nápadu po provoz. Nemusí nahradit existující workflow nástroje; naopak funguje dobře vedle nich jako rozhodovací vrstva, která drží kontext, vztahy a důkazy.

### Service intake / demand

Vzniká požadavek na novou službu nebo změnu služby. S3C Manager zde drží základní kartu služby, vlastníka, účel, portfolio, lifecycle stav, vazbu na capability a první governance kontext.

| Co se eviduje | Proč | Vazba v aplikaci | Výstup |
| --- | --- | --- | --- |
| Service ID, název, účel, typ služby. | Aby služba existovala jako jednoznačný governance objekt. | `/management/new-service`, `/services/{id}/edit`. | Draft service record. |
| Owner, portfolio, lifecycle state. | Aby bylo jasné, kdo odpovídá a kde služba patří. | Service editor, Portfolio detail, Owner load. | První accountability a zařazení do portfolia. |
| První capability nebo C3 kontext. | Aby bylo od začátku jasné, jakou schopnost služba podporuje. | Capability picker, C3 mapping preview. | Vstup pro coverage a readiness. |

### Service portfolio management

Služba se zařadí do portfolia, životního cyklu a kritičnosti. Manažer vidí, zda jde o strategickou, podpůrnou, duplicitní, rizikovou nebo dosluhující službu.

| Co se rozhoduje | Manažerská otázka | UI | Dopad |
| --- | --- | --- | --- |
| Portfolio group / domain / audience. | Kam služba patří a komu slouží? | `/portfolio`, Catalogue browse, Service editor. | Lepší reporting a cílení katalogu. |
| Lifecycle stage/state. | Je služba koncept, návrh, aktivní, dobíhající, nebo vyřazená? | Detail služby, editor. | Řídí publikaci, review a změnové chování. |
| Kritičnost a provozní význam. | Jak moc vadí výpadek nebo nejasný owner? | Service detail, Řízení → Souhrn. | Prioritizace blockerů a review. |

### Architecture & capability mapping

Architekt mapuje službu na business capability, C3 capability, FMN spiral, aplikace, datové objekty a integrační vztahy. Aplikace podporuje TOGAF/ArchiMate logiku bez toho, aby byla plnohodnotným modelovacím nástrojem.

| Objekt | Co znamená | Vazba | Výstup |
| --- | --- | --- | --- |
| Capability | Stabilní schopnost organizace nezávislá na konkrétní implementaci. | `/capabilities`, capability map. | Coverage, gaps, overlaps. |
| C3 entity | Command, Control and Communication prvek v taxonomy. | `/c3/list`, C3 entity workspace. | C3/FMN readiness a vazby na službu. |
| Application / Data object / TIN | Technické a informační prvky podporující službu. | C3 workspace, graph workspace, import. | Dopadová analýza a interoperability kontext. |

### Service design

Před publikací se doplní offering, SLA, support model, cost evidence, dependencies, vlastníci, reviewer a bezpečnostní/klasifikační atributy. To je praktický rozdíl mezi “někde existuje služba” a “služba je spravovatelná”.

| Oblast | Proč je důležitá | Typická pole | Ovlivní |
| --- | --- | --- | --- |
| Offering | Konzument musí vědět, co si může vybrat nebo objednat. | Název offeringu, SLA, jednotka, cena, request model. | Catalogue browse, request flow, readiness. |
| Support model | Provoz musí vědět, kdo službu podporuje a kdy. | Resolver group, support hours, escalation, maintenance. | Řízení → Souhrn, readiness, detail služby. |
| Dependencies | Změna služby bez vazeb je riziko. | Upstream/downstream relation, dependency type, classification. | Impact analysis, Vazby, change review. |

### Readiness gate

Aplikace vyhodnotí připravenost podle pravidel: chybí owner, SLA, capability mapping, dependency classification, review date, offering evidence nebo výjimka. To funguje jako lehký phase gate před schválením.

| Výsledek pravidla | Význam | Co má uživatel udělat | Auditní význam |
| --- | --- | --- | --- |
| Pass | Pravidlo je splněné. | Pokračovat do review nebo publikace. | Dokládá, že služba měla potřebná data. |
| Warning | Údaj není fatální, ale snižuje kvalitu správy. | Doplnit, pokud má být služba manažersky čitelná. | Ukazuje známou slabinu bez blokace. |
| Blocker | Chybí zásadní údaj nebo vazba. | Vrátit se do editoru a doplnit pole. | Brání neřízené publikaci nebo schválení. |
| Exception | Výjimka schválená na čas a s důvodem. | Udržet expiraci a rationale. | Vysvětluje, proč služba dočasně neplní pravidlo. |

### Governance review

Editor nebo admin požádá o review, reviewer posoudí připravenost, rizika a vazby. Rozhodnutí se uloží jako auditovatelný governance decision: approve, reject nebo defer. Výjimku z pravidla schvaluje administrátor v části Připravenost.

| Rozhodnutí | Význam | Povinné vysvětlení | Dopad |
| --- | --- | --- | --- |
| Approve | Služba může pokračovat pro daný účel. | Co bylo posouzeno a za jakých podmínek. | Umožní publikaci, změnu nebo lifecycle transition. |
| Reject | Služba není připravená. | Co musí být opraveno. | Vrací práci ownerovi/editorovi. |
| Defer | Známý problém je dočasně odložen. | Proč je odklad přijatelný a do kdy. | Vytváří sledovatelný závazek. |
| Exception | Pravidlo readiness je vědomě vyňato. | Důvod, evidence, owner, expirace. | Akceptace rizika s auditní stopou. |

### Change / release / transition

Před změnou služby se použije impact analysis: kdo je závislý, jaké capability jsou dotčené, jaké C3 prvky nebo data mohou být ovlivněné. To podporuje change enablement a release management.

| Co se mění | Co S3C Manager ukáže | Proč to pomůže | Další nástroj |
| --- | --- | --- | --- |
| Služba | Závislé služby, offeringy, owner, readiness a decisions. | Reviewer ví, koho změna zasáhne. | ITSM change, Jira, ServiceNow, release board. |
| Capability | Služby podporující schopnost a chybějící coverage. | Architekt vidí dopad změny capability modelu. | EA repository, architecture board. |
| C3 prvek / TIN / data object | Související služby a FMN spiral kontext. | Pomáhá pochopit interoperability dopady. | C3/FMNs evidence, integrace, architektura. |

### Operate & improve

V provozu aplikace drží review due dates, readiness warnings, governance queue, owner load, coverage gaps a overlaps. Tím podporuje continual improvement, ne jen jednorázovou evidenci.

| Provozní signál | Kde je vidět | Co znamená | Typická akce |
| --- | --- | --- | --- |
| Review overdue | Přehled, Reviews, Moje úkoly. | Služba nebyla včas znovu posouzena. | Naplánovat review a doplnit evidence. |
| Owner load | Owner load detail. | Jedna osoba/skupina nese příliš mnoho služeb nebo blockerů. | Přerozdělit ownership nebo stewardship. |
| Capability gaps | Capability gaps a Pokrytí schopností. | Schopnost nemá službu nebo nemá validované mapování. | Doplnit službu, mapping nebo rozhodnutí o nepokrytí. |
| Overlaps | Překryvy schopností. | Více služeb se překrývá bez jasného důvodu. | Rozhodnout o konsolidaci, redundanci nebo výjimce. |

## Role a odpovědnosti

| Role | Co v aplikaci dělá | Co potřebuje pochopit | Typické stránky |
| --- | --- | --- | --- |
| Administrátor | Instaluje, nastavuje uživatele, role, SSO, reference data, importy a moduly. | Že dobré referenční hodnoty a role rozhodují o kvalitě celého cockpit signálu. | `/install`, `/administration`, `/administration/import`. |
| Service owner | Drží správnost služby, readiness, ownership, offeringy, support, SLA a lifecycle. | Že služba není připravená jen tím, že má název. Musí být provozně a governance čitelná. | `/services/{id}`, `/services/{id}/edit`, `/cockpit/my-tasks`. |
| Service delivery manager | Sleduje portfolio health, review deadlines, requestability, SLA/cost evidence a owner load. | Které služby blokují provozní připravenost a proč. | `/operations`, `/operations#owner-load`, `/portfolio`. |
| Enterprise architekt | Mapuje služby na capability, aplikace, data a dependency vztahy. | Že cílem není kreslit všechny diagramy, ale dostat rozhodnutelné vazby do cockpitů. | `/capabilities`, `/services/graph`, `/services/{id}/graph`. |
| C3/FMN taxonomy admin | Spravuje C3 entity, spirals, coverage a mapování služeb na C3 prvky. | Že C3/FMN struktura slouží k readiness a coverage pohledu, ne jen k ukládání taxonomie. | `/c3/list`, `/c3/capability-map-spiral7`, `/spirals`. |
| Reviewer | Schvaluje, odmítá nebo odkládá s odůvodněním. O výjimku žádá administrátora. | Že rozhodnutí musí být srozumitelné za půl roku, ne jen dnes. | `/operations/reviews`, `/operations/decisions`, `/operations/readiness`. |
| Manažer | Čte stav portfolia, rizika, gaps, overlaps, blokery a rozhodnutí. | Nemusí znát datový model; potřebuje vědět, co je připravené, co chybí a co se rozbije změnou. | `/`, `/operations`, `/portfolio`, detail služby. |
| Konzument služby | Hledá službu, chápe nabídku, eligibility, request channel a support. | Která služba je pro něj dostupná, co dostane a jak o ni požádat. | `/catalogue`, `/services/list`, detail služby. |

## Základní objekty v aplikaci

| Objekt | Jednoduchý význam | Co ovlivní | Kam vede dál |
| --- | --- | --- | --- |
| Service Portfolio | Řízená skupina služeb pro reporting, lifecycle a investiční pohled. | Portfolio landing, lifecycle distribution, manažerský pohled. | `/portfolio`, portfolio detail. |
| Service | Hlavní záznam služby s vlastníkem, účelem, lifecycle, supportem a vazbami. | Katalog, readiness, review, rozhodnutí, impact. | `/services/{id}`, `/services/{id}/edit`. |
| Service Offering | Varianta nebo nabídka služby s podmínkami, SLA, cenou nebo request modelem. | Requestability, catalogue browse, publish gate. | Service editor, detail služby. |
| Capability | Schopnost, kterou organizace potřebuje, nezávisle na konkrétní implementaci. | Coverage, gaps, overlaps, architecture mapping. | `/capabilities`, coverage/gaps/overlaps. |
| C3 Capability / entity | C3 taxonomy objekt pro command, control and communication kontext. | Mapa schopností, FMN spiral readiness, mapping služby. | `/c3/list`, C3 entity workspace. |
| FMN Spiral | Baseline nebo inkrement pro federované schopnosti a interoperabilitu. | Filtrování C3 coverage a spiral dashboardy. | `/spirals`, C3 capability map. |
| Readiness Rule | Pojmenované pravidlo, které řekne, zda služba může pokračovat. | Blocker, warning, pass, exception. | `/operations/readiness`, detail služby. |
| Governance Review | Posouzení služby nebo změny reviewerem. | Approve/reject/defer workflow. | `/operations/reviews`. |
| Governance Decision | Auditovatelný záznam schválení, odmítnutí, výjimky nebo odkladu. | Decision log, audit, evidence, management reporting. | `/operations/decisions`. |
| Exception | Časově omezená výjimka z readiness/governance pravidla. | Umožní pokračovat se známým rizikem. | Readiness gate, Decision log. |

## Jak se s aplikací pracuje v praxi

1. Vytvoří se služba přes New Service wizard nebo se naimportuje z CSV/JSON/XLSX.
2. V editoru se doplní vlastník, popis, request model, SLA, support, offeringy, klasifikace a vazby.
3. Architekt přidá capability a C3 mapping, případně doplní aplikace, datové objekty, C3 služby a TINs.
4. Readiness gate ukáže blockery a warningy v lidském jazyce: co chybí, proč je to problém a jak to opravit.
5. Reviewer otevře review modal, provede pre-flight readiness check, zapíše rationale a případně governance decision.
6. Manažer nebo owner sleduje cockpit: moje služby, moje review, blokery, rozhodnutí, request odkazy a capability gaps.
7. Před změnou, publikací, deprecací nebo retirementem se spustí impact analysis.
8. Po provozním cyklu se řeší continual improvement: overdue review, owner load, gaps, overlaps a neplatné výjimky.

## Kdy S3C Manager nasadit a kdy ne

| Situace | Vhodnost | Proč | Doporučení |
| --- | --- | --- | --- |
| Máte služby v Excelu a nikdo neví, kdo je owner. | Velmi vhodné. | S3C Manager rychle vytvoří katalog, ownership a readiness signály. | Importovat data, doplnit ownery, zapnout readiness. |
| Máte ServiceNow/iTop jako CMDB, ale chybí capability a rozhodovací cockpit. | Vhodné jako mezivrstva. | ITSM zůstane system of record, S3C doplní coverage, governance a decision log. | Domluvit vlastnictví polí a synchronizační rozsah. |
| Potřebujete řídit C3/FMN coverage a vazby služeb na capability. | Velmi vhodné. | Aplikace má C3 taxonomy, spirals, mapování a coverage/gaps pohledy. | Zapnout C3 modul, naimportovat taxonomii, mapovat služby. |
| Potřebujete helpdesk pro incidenty a request odkazy. | Nevhodné jako hlavní nástroj. | S3C Manager neřeší ticket frontu ani fulfilment workflow. | Použít Jira SM, ServiceNow, iTop nebo jiný ITSM; S3C propojit linkem. |
| Potřebujete automatickou CMDB discovery. | Nevhodné. | Aplikace neskenuje infrastrukturu a nedělá reconciliation CI. | CMDB discovery nechat specializovanému nástroji. |
| Potřebujete plně modelovat enterprise architekturu v ArchiMate. | Nevhodné jako náhrada. | S3C Manager není diagramový modeler ani centrální EA repository. | EA repository nechat jako master, do S3C přenášet stabilní ID a vazby. |

## Alternativy na trhu a rozdíl proti S3C Manageru

| Nástroj / kategorie | Typická síla | Co si z toho S3C Manager bere | Co nenahrazuje |
| --- | --- | --- | --- |
| ServiceNow ITSM / CSDM | Enterprise ITSM, workflow, CMDB a procesní platforma. | Disciplínu business/technical/application service, portfolio a ownership model. | ServiceNow jako enterprise workflow, CMDB, incident/change execution. |
| Atlassian Jira Service Management | Request, incident, change a service desk workflow. | Jasný request channel a možnost odkázat službu na fulfilment. | Ticketing, fronty požadavků, agent workflow. |
| iTop | Open-source ITSM a CMDB s kontakty, SLA a změnami. | Service catalogue, vlastníky, závislosti a auditovatelnost. | CMDB/ITSM operační inventory, pokud už iTop slouží jako master. |
| BMC Helix ITSM | Velké ITSM/ESM nasazení a provozní workflow. | Procesní důraz na řízení služby a governance. | Plnohodnotnou ITSM/ESM platformu. |
| LeanIX, Ardoq, Bizzdesign, MEGA HOPEX | Enterprise architecture, portfolio a business capability management. | Capability mapy, portfolio thinking, impact a konsolidační pohled. | Generický modelovací workbench a kompletní EA repository. |
| Backstage | Developer portal a software catalog. | Ownership metadata, discoverability, service/component odkazy a exportní profil. | Developer plugin platformu a software engineering portal. |
| Excel, SharePoint, Confluence, PowerBI | Rychlá lokální evidence a reporting. | Nízkou bariéru adopce a čitelnost pro manažery. | Ruční reconciliační práci, slabý audit a nekonzistentní datový model. |

## Vazby na ostatní systémy

S3C Manager je navržený jako interoperabilní, ne dominantní nástroj. Může importovat a exportovat kompaktní katalogový kontrakt, ale nemá nutit ostatní platformy, aby se podřídily jeho datovému modelu. V praxi se určí, kdo je system of record pro které pole.

| Externí oblast | Typická vazba | Co má být master | Co má být v S3C Manageru |
| --- | --- | --- | --- |
| ITSM / ServiceNow / Jira SM | Request URL, change link, incident dashboard link, service offering reference. | Ticket workflow a fulfilment. | Service context, readiness, owner, capability, decision. |
| iTop / CMDB | Service ID, dependency, contact/team, SLA-like metadata. | CI inventory a provozní CMDB, pokud existuje. | Governance stav, coverage, výjimky, manažerské vazby. |
| EA repository / ArchiMate | Capability ID, application service, technology service, relation reference. | Architektonický model a diagramy. | Stabilní vazby, readiness dopad a rozhodovací evidence. |
| Backstage | `catalog-info.yaml`, owner, system, component/service metadata. | Developer portal a komponenty. | Governed service catalogue a manažerský kontext. |
| BI/reporting | Export governance reportů, coverage, readiness a decision logu. | Vizualizace a reporting platforma. | Zdrojové governance a readiness signály. |
| CSV/JSON/XLSX | Baseline import/export a ruční výměna. | Dočasný přenosový formát. | Validovaný, auditovatelný záznam po importu. |

## Vnitřní navigační vazby

- **`/` Přehled** — Pracovní fronta: blokace, revize po termínu a neověřené vazby, za všechny služby nebo jen za vaše.
- **`/catalogue` a `/services/list`** — Katalog a seznam služeb pro hledání, filtrování, browse podle portfolia, audience a domény.
- **`/services/{id}`** — Detail služby: manažerský i technický pohled na jednu službu, vazby, lifecycle, readiness a decisions.
- **`/services/{id}/edit`** — Editor služby: místo, kde se opravují pole, která readiness nebo review označí jako chybějící.
- **`/capabilities` a `/c3/*`** — Capability a C3/FMN pohledy: coverage, gaps, overlaps, taxonomy, C3 entity workspace a spirals.
- **`/operations`** — Souhrn řízení: blokace, revize, rozhodnutí, zátěž vlastníků a kvalita dat.
- **`/operations/readiness`** — Human-language gate: co chybí, proč je to problém, jak to opravit a zda existuje výjimka.
- **`/operations/reviews` a `/operations/decisions`** — Review workflow a auditovatelný rozhodovací deník.
- **`/services/{id}/graph`** — Graf okolí jedné služby pro posouzení dopadu změny.
- **`/import` a `/administration/import`** — Import a dry-run pro vstupní data z CSV, JSON, XLSX a ArchiMate XML.

## Rizika špatného použití

| Špatný vzorec | Proč vadí | Jak to dělat správně |
| --- | --- | --- |
| Ukládat do S3C Manageru všechny technické CI. | Z nástroje se stane poloviční CMDB bez discovery a reconciliation. | Držet jen službově a governance relevantní objekty, detailní CI nechat CMDB. |
| Používat readiness score jako absolutní pravdu. | Readiness je sada pravidel, ne náhrada odborného posouzení. | Číst konkrétní blockers/warnings a rozhodovat s rationale. |
| Mapovat capability jen proto, aby “něco bylo zelené”. | Vzniká falešné coverage a špatné manažerské závěry. | Rozlišovat primary/supporting/enabling/dependent mapping a validovat ho. |
| Schvalovat výjimky bez expirace. | Výjimka se změní v trvalý dluh bez vlastníka. | Každá exception má mít důvod, ownera, evidence a datum expirace. |
| Neurčit field ownership mezi S3C a ITSM/EA/CMDB. | Data se začnou rozcházet a uživatelé nebudou věřit žádnému pohledu. | U každého integračního pole určit system of record a směr synchronizace. |
