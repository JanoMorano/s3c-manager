# Slovník zkratek, pojmů a stavů

Tato kapitola vysvětluje pojmy používané v S3C Manageru, dokumentaci, API, ITIL/TOGAF kontextu, C3/FMN oblasti, importech, administraci a governance workflow. Slouží jako rychlý slovník pro administrátory, service ownery, reviewery, architekty, manažery i integrátory.

> **Proč je slovník důležitý:** v governance nástroji nestačí, aby uživatel viděl hodnotu pole. Musí také chápat, co ta hodnota znamená pro schválení, audit, dopadovou analýzu, reporting a odpovědnost. Nejvíce chyb vzniká ve chvíli, kdy si tým plete například service_status s lifecycle_state , service ownera s administrátorem nebo review s rozhodnutím.

## Standardy a veřejné zdroje

S3C Manager není kopií jednoho standardu. Používá praktický průnik service managementu, enterprise architektury, projektového řízení a C3/FMN interoperability. Slovník proto drží jazyk těchto oblastí pohromadě, aby uživatelé mluvili stejnými pojmy i tehdy, když přicházejí z různých týmů.

| Zdroj | Odkaz | Jak se promítá do aplikace |
| --- | --- | --- |
| ITIL 4 | [PeopleCert ITIL 4 Foundation](https://www.peoplecert.org/products/ITIL-4/itil-4-foundation) | Service catalogue, external request, service level, change enablement, continual improvement, ownership a provozní odpovědnost. |
| TOGAF Standard | [The Open Group TOGAF Standard](https://publications.opengroup.org/standards/togaf) | Capability mapping, portfolio governance, architektonické vrstvy, gap analysis a dopadové vazby. |
| ArchiMate | [The Open Group ArchiMate Standard](https://publications.opengroup.org/standards/archimate) | Pojmy jako capability, application component, data object, technology service, relationship a architecture viewpoint. |
| PMI / PMBOK | [PMI PMBOK Guide](https://www.pmi.org/pmbok-guide-standards/foundational/pmbok) | Decision log, RAID logika, change request, milestone, stakeholder, dependency a řízení přínosů. |
| NATO FMN | [Federated Mission Networking public portal](https://coi.nato.int/FMNPublic/SitePages/Home.aspx) | FMN spiral, interoperability baseline, mission network context, C3 capability a technologické vazby. |

## Nejčastější záměny

Tato část je nejdůležitější pro každodenní práci. Nejde jen o slovník, ale o prevenci špatného zadání dat. Špatně pochopený pojem může změnit readiness výsledek, publikovatelnost služby, dopadovou analýzu nebo auditní stopu.

| Pojmy | Správné rozlišení | Dopad v aplikaci |
| --- | --- | --- |
| Service vs C3 Service | **Service** je katalogová služba pro business nebo ITSM řízení. **C3 Service** je položka C3 taxonomy v interoperabilním nebo FMN kontextu. | Katalogová služba se edituje v Services. C3 Service se spravuje v C3 workspace. Vazba mezi nimi je mapping, ne totéž ID. |
| `service_status` vs `lifecycle_state` | `service_status` je veřejný/legacy stav služby. `lifecycle_state` je workflow stav pro řízení průchodu draft → design → active → retiring → retired. | Stav služby a publish gate se mají řídit workflow stavem. Status může sloužit pro kompatibilitu, reporting nebo starší integrace. |
| Capability vs Application | Capability říká, co organizace umí nebo potřebuje umět. Application je konkrétní nástroj, systém nebo komponenta, která capability podporuje. | Chybějící aplikace neznamená vždy chybějící capability. Chybějící capability mapping ale znamená governance mezeru služby. |
| Owner vs Admin | Owner odpovídá za službu, data a rozhodnutí v doméně. Admin spravuje systém, uživatele, reference data a platformní nastavení. | Admin může technicky měnit data, ale governance odpovědnost zůstává na vlastníkovi služby nebo capability. |
| Review vs Decision | Review je proces posouzení. Decision je auditovatelný výsledek tohoto posouzení. | Review bez decision logu říká, že někdo něco kontroloval. Decision log říká, co bylo schváleno, proč, kým, na jak dlouho a s jakým dopadem. |
| Exception vs Warning | Warning upozorňuje na problém. Exception je schválené přijetí odchylky nebo rizika. | Warning může být signál pro opravu. Exception musí mít důvod, vlastníka, expiraci a auditní záznam. |
| Request channel vs `request_channel_url` | Request channel může být externí ticketing, e-mail, formulář nebo portál. `request_channel_url` je konkrétní externí odkaz, kterým uživatel službu požádá. | Pokud se objednává mimo aplikaci, S3C Manager má držet alespoň link a governance kontext, ne suplovat celý ticketing. |
| SSO role vs service role assignment | SSO role určuje přístup do aplikace. Service role assignment určuje odpovědnost ke konkrétní službě. | Uživatel může být běžný viewer v platformě, ale zároveň být vlastníkem konkrétní služby, pokud to organizace dovolí. |

## Aplikační a technické zkratky

| Zkratka / pojem | Význam | Vysvětlení v S3C Manageru |
| --- | --- | --- |
| S3C | Service, Capability, C3 context | Název aplikace a jejího zaměření: služby, schopnosti a C3/FMN vazby v jednom governance cockpit modelu. |
| Detail služby | Stránka jedné služby | Popis, objednání, podpora, vazby, připravenost a historie na jednom místě. Ve starších materiálech „Service 360“. |
| KPI | Key Performance Indicator | Řídicí metrika v cockpit, operations a portfolio stránkách. Například ready services, blocked services, overdue reviews, capability gaps. |
| SLA | Service Level Agreement | Dohoda o úrovni služby. V aplikaci pomáhá posoudit, zda služba má jasně popsanou dostupnost, podporu a očekávání. |
| OLA | Operational Level Agreement | Interní podpůrná dohoda mezi týmy, které službu provozně zajišťují. |
| UC | Underpinning Contract | Externí podpůrná smlouva. Typicky dodavatelský kontrakt, bez kterého nelze garantovat službu. |
| API | Application Programming Interface | REST/JSON rozhraní aplikace pod `/api/v1`, používané frontendem i externími integracemi. |
| REST | Representational State Transfer | Styl API, ve kterém klient pracuje se zdroji přes HTTP metody GET, POST, PUT/PATCH a DELETE. |
| DB | Database | PostgreSQL databáze, kde jsou uloženy služby, C3 taxonomy, vazby, review, decision logy a platformní nastavení. |
| JSON | JavaScript Object Notation | Hlavní formát API odpovědí, importů a některých konfiguračních hodnot. |
| CSV | Comma-Separated Values | Tabulkový textový importní formát pro služby, capability mapping nebo C3 data. |
| XLSX | Excel workbook | Sešit Excelu, vhodný pro řízený import z analytických nebo architektonických tabulek. |
| XML | Extensible Markup Language | Formát používaný hlavně u ArchiMate nebo jiných modelovacích exportů. |
| UUID | Universally Unique Identifier | Stabilní jednoznačný identifikátor. Důležitý hlavně u C3 položek, importů a vazeb. |
| URL | Uniform Resource Locator | Adresa stránky, API endpointu nebo externího zdroje. V aplikaci se používá například pro request channel, dokumentaci a externí ticketing. |
| SSO | Single Sign-On | Centrální přihlášení přes identity provider. Umožňuje, aby uživatel nemusel mít lokální heslo v aplikaci. |
| JWT | JSON Web Token | Tokenový mechanismus pro auth runtime nebo integrace podle nasazení aplikace. |
| RBAC | Role-Based Access Control | Oprávnění podle role nebo skupiny. V aplikaci určuje, kdo může číst, editovat, schvalovat nebo administrovat. |
| MFA | Multi-Factor Authentication | Vícefaktorové ověření, typicky řešené externím identity providerem nebo SSO vrstvou. |
| UI | User Interface | Vizuální rozhraní aplikace: formuláře, tabulky, grafy, navigace, tlačítka. |
| UX | User Experience | Celková použitelnost: zda administrátor chápe pole, manažer chápe dopad a reviewer chápe, co schvaluje. |
| CRUD | Create, Read, Update, Delete | Základní operace nad entitou: založení, zobrazení, úprava, smazání. |
| ETL | Extract, Transform, Load | Importní proces: načíst data, normalizovat je, uložit do cílového modelu. |
| Dry-run | Zkušební běh bez zápisu | Importní kontrola, která ukáže dopady, chyby a změny bez toho, aby změnila databázi. |
| Upsert | Update or insert | Importní operace, která existující záznam aktualizuje a nový záznam založí. |
| Stub | Dočasný zástupný záznam | Používá se, když import najde vazbu na objekt, který ještě není kompletně založený. |
| Batch | Dávka | Skupina importovaných řádků nebo souborů, která má společný auditní záznam. |
| Reference data | Číselníky | Spravované hodnoty pro typy, klasifikace, životní cyklus, kritičnost, taxonomie a další volby. |
| Audit log | Auditní stopa | Záznam toho, kdo, kdy, co změnil nebo schválil. Je důležitý pro governance a dohledatelnost. |
| Manifest | Popis obsahu balíku | Soubor nebo část importu, která popisuje, co je v balíku a jak se to má zpracovat. |
| Backstage | Developer portal | Možná externí integrace pro technický katalog služeb, komponent a ownershipu. |
| MCP | Model Context Protocol | Protokol, kterým se k aplikaci připojí AI asistent. Viz [09 Uživatel](09-user.md). |
| OIDC | OpenID Connect | Firemní přihlášení přes AD FS, Entra ID nebo Keycloak. |

## ITIL a ITSM zkratky

Tyto pojmy popisují provozní řízení služby. V S3C Manageru se neimplementuje celý ITIL procesní svět, ale aplikace drží metadata a rozhodovací body, které s ITSM procesy přímo souvisejí.

| Pojem | Význam | Jak se používá v aplikaci |
| --- | --- | --- |
| ITIL | IT Infrastructure Library | Referenční rámec pro řízení IT služeb. V aplikaci inspiruje service catalogue, readiness, review, change a continual improvement. |
| ITSM | IT Service Management | Řízení IT služeb napříč návrhem, provozem, podporou a zlepšováním. |
| SVS | Service Value System | ITIL pojem pro systém, který vytváří hodnotu přes služby, governance a continual improvement. |
| SVC | Service Value Chain | ITIL model aktivit od demand po value. S3C Manager podporuje části plan, design & transition, obtain/build, deliver & support a improve. |
| Service Catalogue | Katalog služeb | Řízený seznam služeb, jejich ownerů, offeringů, lifecycle stavů, requestability a vazeb. |
| Service Portfolio | Portfolio služeb | Širší pohled na služby v celém životním cyklu: plánované, aktivní, dosluhující, vyřazené. |
| Service Request | Požadavek na službu | Žádost konzumenta o službu, změnu nebo přístup. V S3C Manageru může být evidovaná interně nebo odkázaná na externí ticketing. |
| Change Enablement | Řízení změn | Používá dopadovou analýzu, dependency, decision log a readiness před změnou služby. |
| Incident Management | Řízení incidentů | S3C Manager incidenty neřeší, ale může ukázat dopad služby, ownera a závislosti pro rychlé směrování. |
| Problem Management | Řízení problémů | Pomáhá hledat opakující se slabiny, coverage gaps, dependency rizika a governance blokery. |
| Service Level Management | Řízení úrovní služeb | Využívá SLA/OLA/UC data a readiness pravidla typu chybějící SLA. |
| Continual Improvement | Průběžné zlepšování | V aplikaci se projevuje přes warnings, blockers, review due dates, owner load a coverage gaps. |
| CMDB | Configuration Management Database | S3C Manager není plná CMDB. Může ale držet governance kontext a vazby na CI nebo externí CMDB. |
| CI | Configuration Item | Konfigurační položka v CMDB. V S3C Manageru typicky externí vazba na aplikaci, infrastrukturu nebo službu. |
| CAB | Change Advisory Board | Skupina posuzující změny. V aplikaci může odpovídat reviewerům, governance decision procesu nebo rozhodovací evidenci. |
| RACI | Responsible, Accountable, Consulted, Informed | Model odpovědností. Pomáhá rozlišit ownera, reviewera, správce a konzultované stakeholdery. |
| RTO | Recovery Time Objective | Maximální cílový čas obnovy služby po výpadku. |
| RPO | Recovery Point Objective | Maximální přijatelná ztráta dat vyjádřená časem. |
| KEDB | Known Error Database | Databáze známých chyb. S3C Manager ji nenahrazuje, ale může doplnit kontext služby a závislostí. |

## TOGAF, EA a ArchiMate

Enterprise architektura v S3C Manageru slouží hlavně pro pochopení vazeb: jak služba podporuje capability, jaké aplikace a data používá, kde vzniká dopad změny a kde je mezera v pokrytí.

| Pojem | Význam | Praktické použití v S3C Manageru |
| --- | --- | --- |
| EA | Enterprise Architecture | Disciplína pro řízení vztahu mezi strategií, business capability, aplikacemi, daty a technologií. |
| TOGAF | The Open Group Architecture Framework | Rámec pro architekturu podniku. Aplikace využívá jeho logiku při capability mappingu a governance. |
| ADM | Architecture Development Method | TOGAF metoda pro tvorbu architektury. S3C Manager podporuje vybrané části přes portfolio, readiness a impact analysis. |
| Architecture Repository | Architektonické úložiště | S3C Manager není plný repository nástroj, ale může sloužit jako řízený katalog vazeb a governance stavu. |
| Architecture Landscape | Architektonická krajina | Soubor současných, cílových a přechodových architektur. V aplikaci se částečně odráží v lifecycle, portfolio a capability mapách. |
| Business Capability | Schopnost organizace | Stabilní popis toho, co organizace umí nebo potřebuje umět, nezávisle na konkrétní aplikaci. |
| Value Stream | Tok hodnoty | Řetězec aktivit vytvářející hodnotu. V aplikaci může být nepřímo reprezentován přes procesy, služby a capability. |
| Application Component | Aplikační komponenta | Konkrétní systém nebo modul podporující službu nebo capability. |
| Data Object | Datový objekt | Datová entita, kterou služba vytváří, čte, mění nebo sdílí. |
| Technology Service | Technologická služba | Technická služba poskytovaná infrastrukturní nebo platformní vrstvou. |
| ArchiMate | Modelovací jazyk EA | Slouží jako zdroj importovaných vztahů a objektů z architektonických nástrojů. |
| Motivation | Motivační vrstva ArchiMate | Důvody, cíle, požadavky nebo omezení. V S3C Manageru může odpovídat rationale, decision logu a governance důvodům. |
| Gap | Mezera | Chybějící capability coverage, chybějící mapping, neobsazený owner nebo chybějící služba pro důležitou capability. |
| Roadmap | Plán přechodu | Postupné doručování změn. V aplikaci se váže na lifecycle, portfolio a rozhodnutí. |
| Work Package | Balík práce | Projektová nebo realizační část změny. S3C Manager jej může odkazovat, ale není náhradou projektového nástroje. |

## PMI a projektové řízení

Projektové řízení se v aplikaci objevuje hlavně ve chvíli, kdy se služba mění, zavádí, vyřazuje nebo když se rozhodnutí promítá do roadmapy. S3C Manager není PM tool, ale dává projektům přesnější kontext dopadů a odpovědností.

| Pojem | Význam | Vazba na aplikaci |
| --- | --- | --- |
| PMI | Project Management Institute | Organizace vydávající projektové standardy a PMBOK Guide. |
| PMBOK | Project Management Body of Knowledge | Soubor principů a postupů projektového řízení. V aplikaci je relevantní pro změny, rizika, stakeholdery a rozhodnutí. |
| PMO | Project Management Office | Tým dohlížející na projekty. Může používat S3C Manager pro portfolio dopady a readiness změn. |
| WBS | Work Breakdown Structure | Rozpad projektu na práci. Aplikace WBS nevede, ale může poskytnout kontext služeb, vazeb a ownerů. |
| RAID | Risks, Assumptions, Issues, Dependencies | Projektový přehled rizik, předpokladů, problémů a závislostí. V S3C Manageru souvisí s readiness and governance signalsem, dependency a impact analysis. |
| Risk | Riziko | Nejistota s možným dopadem. V aplikaci se objevuje u blockers, warnings, readiness and governance signals a exception flow. |
| Issue | Aktuální problém | Něco, co už nastalo a musí se řešit. Například overdue review nebo chybějící owner u live služby. |
| Dependency | Závislost | Vazba mezi službami, capability, C3 prvky, aplikacemi nebo daty. Je klíčová pro impact analysis. |
| Milestone | Milník | Důležitý bod v čase. V aplikaci může být nepřímo navázán na review due date, release, transition nebo lifecycle change. |
| Benefit | Přínos | Hodnota, kterou má služba nebo změna dodat. V aplikaci se promítá do purpose, business value a portfolio kontextu. |
| Stakeholder | Zainteresovaná strana | Owner, reviewer, konzument, manažer, architekt, bezpečnostní role nebo provozní tým. |
| Change Request | Požadavek na změnu | Může být evidován v externím nástroji. S3C Manager poskytuje dopad a governance podklady. |
| Decision Log | Evidence rozhodnutí | Auditovatelný záznam rozhodnutí, rationale, dopadu, platnosti a evidence. |

## C3, FMN a NATO kontext

C3 část aplikace propojuje katalog služeb s interoperabilním, capability a mission-network pohledem. Je užitečná tam, kde nestačí vědět, že služba existuje, ale je potřeba rozumět tomu, jak podporuje komunikační, velitelské, datové nebo operační schopnosti.

| Zkratka / pojem | Význam | Jak se promítá do S3C Manageru |
| --- | --- | --- |
| C3 | Command, Control and Communications | Doména schopností a prvků pro velení, řízení a komunikace. V aplikaci má vlastní taxonomy, board, grafy a entity workspace. |
| C2 | Command and Control | Užší velitelsko-řídicí oblast. V C3 taxonomy může být capability nebo klasifikační kontext. |
| C4ISR | Command, Control, Communications, Computers, Intelligence, Surveillance and Reconnaissance | Širší doménový pojem. V aplikaci může pomáhat při klasifikaci služeb a capability. |
| FMN | Federated Mission Networking | Koncept federovaného mission networkingu. V aplikaci se objevuje přes spirals, baselines a interoperability mapping. |
| Spiral | FMN inkrement nebo baseline | Skupina pravidel, capability nebo interoperability očekávání. Používá se v C3 dashboardech a capability coverage. |
| Baseline | Referenční sada schopností nebo pravidel | Výchozí sada pro posouzení, zda je služba nebo capability v daném FMN kontextu pokrytá. |
| TIN | Technology Interaction | Technologická interakce nebo vazba, která popisuje, jak spolu prvky technicky komunikují. |
| COI | Community of Interest | Komunita zájmu nebo operační oblast sdílející informace, služby či standardy. |
| BP | Business Process | Procesní položka v C3 taxonomy. Pomáhá vysvětlit, jaká činnost službu nebo capability používá. |
| BR | Business Role | Role v business nebo operačním procesu. Může být zdrojem odpovědnosti nebo uživatelské perspektivy. |
| UA | User Application | Uživatelská aplikace nebo aplikační služba v C3 kontextu. |
| Interoperability | Schopnost spolupracovat | Schopnost služeb, systémů nebo dat komunikovat a být společně použitelné napříč organizacemi nebo mission networks. |
| Mission Network | Operační síť | Prostředí, ve kterém se služby, capability a technické interakce používají pro konkrétní misi nebo spolupráci. |
| Capability Package | Balík schopností | Seskupení capability, služeb, dat, aplikací a technických prvků pro konkrétní účel. |

## Databázové a API pojmy v aplikaci

Následující názvy se často objevují v API, exportech, importech, logice UI a dokumentaci. Uživatel je nemusí znát pro běžné klikání, ale admin, integrátor a analytik by měli chápat, co ovlivňují.

| Pojem / tabulka | Význam | Vazby a dopad |
| --- | --- | --- |
| `service_catalog` | Základní karta služby. | Zdroj pro detail služby, catalogue, cockpit, readiness, portfolio a impact analysis. |
| `service_offering` | Nabídka služby pro konzumenta. | Ovlivňuje requestability, katalogový detail a readiness pravidlo, zda služba má nabídku. |
| `service_flavour` | Legacy variant evidence. | Historická varianta služby pro import, audit a export; nové konzumní nabídky řeší service_offering. |
| `service_relation` | Vztah mezi službami. | Zdroj pro Vazby, Impact Analysis a dependency pohledy. |
| `service_c3_mapping` | Mapování služby na C3/capability prvek. | Klíčové pro C3 coverage, capability gaps a readiness pravidla. |
| `readiness_rule` | Pravidlo připravenosti. | Definuje, co musí služba splnit před publish, review nebo provozem. |
| `readiness_exception` | Výjimka z readiness pravidla. | Umožňuje řízené přijetí odchylky s důvodem, vlastníkem a expirací. |
| `governance_review` | Review proces. | Řídí posouzení služby, capability nebo změny reviewerem. |
| `governance_decision` | Rozhodnutí. | Auditní výsledek review nebo výjimky. Má rationale, affects, expires a evidence. |
| `request_channel_url` | Externí odkaz na kanál, přes který lze službu požádat. | ITSM portál, formulář, e-mailový proces nebo jiný řízený objednávkový kanál mimo interní ticketing S3C Manageru. |
| `c3_taxonomy` | C3 strom nebo taxonomy položky. | Zdroj pro C3 list, C3 detail, C3 graph, Mapa schopností a capability mapu. |
| `C3 mapping/review state` | Governance stav odvozený z C3 detailu, mappingu, coverage a review evidence. | Samostatná board tabulka není aktivní součástí produktu. |
| `platform.users` | Uživatelé aplikace. | Zdroj pro přihlášení, owner pickery, assigned_to a auditní identitu. |
| `platform.users.preferred_lang` | Uživatelský jazyk a téma. | Aktivní per-user preference uložené přímo u uživatele; generic key-value preference endpoint je retired. |
| `dashboard/inbox read model` | Agregovaný osobní pracovní pohled. | Zdroj pro Moje úkoly, owner load, review frontu, decisions a readiness signály bez samostatné notification tabulky. |
| `import_batch` | Importní dávka. | Skupina importovaných souborů/řádků s auditním stavem. |
| `import_row` | Řádek importu. | Umožňuje dohledat, který zdrojový řádek způsobil změnu nebo chybu. |
| `import_issue` | Chyba nebo varování importu. | Popisuje validační problém, konflikt nebo referenční chybu. |

## Workflow stavy

Workflow stavy mají být v aplikaci čitelné a konzistentní. Manažer má chápat, kde se služba nachází, reviewer má chápat, co může schválit, a admin má vědět, které pole mění procesní význam.

### Životní cyklus služby

| Stav | Význam |
| --- | --- |
| `draft` | Koncept. Údaje se doplňují. |
| `design` | Návrh. Služba se připravuje k publikaci. |
| `active` | Aktivní. Splnila povinná pravidla a používá se. |
| `retiring` | Dobíhající. Nemá se nově objednávat, hledá se náhrada. |
| `retired` | Vyřazená. |

### Review, decision a request stavy

| Oblast | Stavy | Význam |
| --- | --- | --- |
| Governance review | `pending`, `in_review`, `approved`, `rejected`, `deferred`, `cancelled` | Fronta a výsledek posouzení. Změna statusu má probíhat přes modal s rationale. |
| Governance decision | `approved`, `rejected`, `deferred`, `cancelled` | Auditní rozhodnutí. Musí být jasné, co bylo rozhodnuto a proč. |
| External request | `submitted`, `routed`, `fulfilled`, `rejected`, `cancelled` | Interní request workflow je retirorované; aktivní stav požadavku patří do externího ITSM. |
| Import row | `ok`, `warn`, `error`, `skipped`, `processing` | Technický stav importního řádku nebo záznamu během dry-run a commit fáze. |

## Badge, severity a vizuální signály

Badge a barvy nejsou dekorace. Jsou to signály pro rozhodnutí. Uživatel má podle nich poznat, co je hotové, co je varování a co blokuje další krok.

| Signál | Význam | Jak reagovat |
| --- | --- | --- |
| `P0` | Kritický problém. | Řešit okamžitě, typicky brání publish, review nebo provozní důvěře. |
| `P1` | Vysoká priorita. | Řešit před schválením nebo před nejbližším review. |
| `P2` | Střední priorita. | Naplánovat opravu nebo explicitně zdůvodnit odklad. |
| `blocker` | Blokující problém. | Nelze pokračovat bez opravy nebo governance výjimky. |
| `warning` | Varování. | Ověřit, doplnit data nebo přijmout riziko s vysvětlením. |
| `ready` | Připraveno. | Sekce nebo pravidlo splňuje očekávání. |
| `exception` | Schválená výjimka. | Sledovat expiraci a vazbu na rozhodnutí. |
| `overdue` | Po termínu. | Review nebo úkol už měl být proveden. |
| `due soon` | Brzy po termínu. | Připravit review, doplnit data nebo eskalovat ownerovi. |
| `neutral` | Informační stav. | Není nutná akce, slouží k orientaci. |

## Jak slovník používat v praxi

### Manažer čte cockpit

Manažer by měl znát hlavně KPI, lifecycle, blocker, overdue, capability gap a decision log. Díky tomu pozná, zda je problém v datech, službě, odpovědnosti nebo rozhodnutí.

### Admin upravuje reference data

Admin musí chápat rozdíl mezi číselníkem a transakčními daty. Změna názvu, kódu, klasifikace nebo lifecycle hodnoty může ovlivnit formuláře, filtry, readiness a reporting.

### Reviewer zapisuje rozhodnutí

Reviewer má rozlišit review, decision, exception, rationale, evidence a expires_at. Bez toho decision log nevysvětluje, co bylo schváleno a proč.

### Architekt mapuje C3

Architekt musí rozlišit capability, C3 item, C3 service, application, data object, TIN a spiral. Jinak bude graf vizuálně plný, ale analyticky nepoužitelný.

### Integrátor používá API

Integrátor má znát ID, code, UUID, upsert, dry-run, import batch a conflict. Důležité je neposílat data přímo na commit bez server-side validace.

### Service owner doplňuje službu

Owner potřebuje chápat owner, offering, requestable, SLA, support model, dependency, lifecycle a readiness. To jsou pojmy, které rozhodují o publikaci služby.

### Časté chyby v pojmech

| Chyba | Proč vadí | Správný postup |
| --- | --- | --- |
| Capability se zakládá jako aplikace. | Ztratí se business význam a coverage analýza bude špatně. | Capability popisuje schopnost. Aplikace je jen prostředek, který ji podporuje. |
| Retired služba zůstane requestable. | Konzument může objednat službu, která už nemá být používána. | Při vyřazení zkontrolovat requestability, offeringy, relation a náhradu. |
| Warning se bere jako schválená výjimka. | Audit neobsahuje důvod, platnost ani ownera rizika. | Pro přijetí rizika založit exception nebo decision. |
| Review modal se použije bez rationale. | Později není jasné, proč reviewer rozhodl. | Každý status change má mít rationale a podle potřeby evidence. |
| Import se bere jako zdroj pravdy bez kontroly. | Externí tabulka může přepsat kvalitní ruční data chybnými hodnotami. | Používat dry-run, konflikty a import review. |
| Mapa schopností lane se zamění za technický status. | Board přestane řídit governance průchod a začne jen opisovat zdrojový import. | Držet zvlášť zdrojový status a board/governance stav. |
