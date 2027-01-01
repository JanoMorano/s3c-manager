# Katalog, detail a editor služby

Služba je hlavní řízený objekt aplikace. Katalog říká, co organizace poskytuje, detail služby vysvětluje souvislosti a editor drží všechna pole, která rozhodují o readiness, governance, capability coverage a provozní použitelnosti.

## Teoretický význam katalogu služeb

V ITIL pojetí je service catalogue řízený zdroj pravdy o službách dostupných uživatelům a organizaci. V S3C Manageru katalog není jen seznam názvů. Každá služba má vlastnictví, lifecycle, request model, offeringy, SLA, support, dependency vazby, capability mapping, C3 mapping, readiness pravidla a governance historii.

> **Pravidlo pro uživatele:** služba je dobře založená teprve tehdy, když jí rozumí konzument, service owner, reviewer i manažer. Technický název a jeden owner nestačí. Musí být jasné, co služba poskytuje, komu, za jakých podmínek, kdo ji podporuje, na čem závisí a jaké capability/C3 prvky pokrývá.

## Hlavní stránky a jejich účel

| Route | Účel | Typ práce | Kdo ji používá |
| --- | --- | --- | --- |
| `/catalogue` | Business přehled katalogu a attention services. | Read-only browse, orientace, vstup do requestable služeb. | Konzument, manažer, service owner. |
| `/services/list` | Administrativní seznam všech služeb. | Filtrování, řazení, export, hromadná orientace. | Editor, admin, owner, architekt. |
| `/services/{id}` | Detail jedné služby. | Čtení souvislostí, readiness, offerings, supportu, coverage a decisions. | Všechny role podle oprávnění. |
| `/services/{id}/edit` | Hlavní editor služby. | Zápis polí, kolekcí, vazeb, C3 mappingu, supportu a operational links. | Editor, admin, vlastník se zápisovým právem. |
| `/management/new-service` | Wizard pro založení nové služby. | Vytvoření draft záznamu a redirect do editoru. | Owner, editor, admin. |
| `/services/{id}#governance` | Historie změn služby, na záložce Správa. | Read-only audit trail. | Admin, reviewer, auditor, owner. |
| `/services/{id}/graph` | Graf vazeb jedné služby. | Dopadové čtení závislostí. | Architekt, owner, reviewer. |

## Catalogue browse

Catalogue browse je pro uživatele, který nechce číst celou administrativní tabulku. Má odpovědět na otázky: “Jaké služby existují?”, “Která služba je pro mě?”, “Je objednatelná?”, “Kdo ji podporuje?” a “Kde si ji vyžádám?”.

| Prvek | Co ukazuje | Proč existuje | Vazba |
| --- | --- | --- | --- |
| KPI / headline | Počet služeb, live/draft/review, average completeness, C3 mapped. | Rychlá kontrola kvality katalogu. | `GET /api/v1/stats/dashboard-headline`, completeness data. |
| Browse by Portfolio | Karty nebo skupiny služeb podle portfolio. | Konzument a manažer přemýšlí podle oblasti hodnoty, ne podle DB tabulky. | `portfolio_group_code`. |
| Browse by Audience | Služby podle cílové skupiny nebo eligibility. | Uživatel vidí, které služby jsou pro něj relevantní. | `target_audience_summary`, audience policies. |
| Browse by Domain | Služby podle domény nebo capability oblasti. | Pomáhá architektovi a managerovi procházet službové portfolio po kontextu. | Domains, C3/capability mapping. |
| Attention services | Služby s nízkou completeness, readiness blockery nebo čekajícím review. | Katalog nemá být jen katalog; má ukazovat, kde je evidence slabá. | Service detail nebo editor. |
| Request a service | Vstup do requestable katalogu. | Konzument nemá hledat technický editor. | `/services/list?requestable=true` nebo detailní request flow. |

## Seznam služeb

Seznam na `/services/list` slouží k hledání a správě služeb.

![Seznam služeb](../../../frontend/public/img/help/cs/service-list.webp)

| Filtr | Co dělá |
| --- | --- |
| Hledat službu | Hledá v názvu, ID, popisech, cílové skupině a dalších textech. |
| Portfolio | Služby jednoho portfolia. |
| Vlastník | Část jména nebo e-mailu kohokoli s rolí u služby. |
| Stav | Koncept, Aktivní, Dobíhající, Vyřazená, nebo dobíhající a vyřazené dohromady. |
| Úplnost | Podíl vyplněných údajů, nebo služby bez vlastníka, bez způsobu objednání a bez schopnosti C3. |
| Doména | Služby dostupné v dané doméně. |

Barevná tlačítka pod filtry ukazují nejčastější nedostatky s počtem služeb. Zobrazí se jen ta, u kterých je co řešit. Dalším kliknutím filtr zrušíte.

| Sloupec | Význam |
| --- | --- |
| Služba | Název, ID a typ. Kliknutím na záhlaví seřadíte podle názvu. |
| Stav | Stav životního cyklu. |
| Vlastník | Vlastník služby. „Bez vlastníka“ je červeně. |
| Úplnost | Zelená od 80 %. |
| Další krok | První nedostatek, který můžete opravit. Odkaz otevře správnou část editoru. |

Nastavené filtry jsou v adrese stránky, takže odkaz na výběr můžete poslat kolegovi. **Exportovat CSV** uloží právě vyfiltrované služby. Tlačítko mají editoři a administrátoři.

## Detail služby

![Detail služby](../../../frontend/public/img/help/cs/service-detail.webp)

Nahoře je název, stav, ID, portfolio a vlastník. Tlačítko **Upravit** vidí editor. **Objednat službu** se zobrazí, když má služba vyplněný odkaz pro objednání.

| Záložka | Co obsahuje |
| --- | --- |
| Přehled | Dostupnost, obnova a dodání, popis, přínos, co služba zahrnuje a nezahrnuje. |
| Jak ji získat | Kdo a jak může službu objednat, nabídky, doba dodání a schvalování. |
| Podpora / SLA | Kdo službu podporuje, kdy a jak eskalovat, SLA a provozní odkazy. |
| Vazby | Na čem služba závisí a co závisí na ní. |
| Správa | Připravenost podrobně, údaje pro řízení, mapování C3, historie vlastníků a změn. |

Vpravo je kontrola publikace: splněná pravidla mají zelenou značku, nesplněná červený křížek a odkaz na opravu. Na telefonu je tento seznam nad textem. Pod ním jsou lidé, termín revize a odkazy na graf, revize a rozhodnutí.

## Editor služby

![Editor služby](../../../frontend/public/img/help/cs/service-editor.webp)

Editor má pět částí: Identita a hodnota, Nabídky a SLA, Vlastnictví a podpora, Vazby a C3 mapování a Evidence (jen pro administrátora). Číslo nebo štítek u části říká, že v ní něco chybí.

| Tlačítko | Co udělá |
| --- | --- |
| Uložit koncept | Uloží změny, i když nějaké údaje chybí. |
| Uložit & publikovat | Uloží a přepne službu do stavu Aktivní. Když některé povinné pravidlo není splněné, publikaci odmítne a vypíše důvody. |
| Zahodit a zpět | Zahodí neuložené změny. |

ID služby se po založení už nemění.

Když službu mezitím uložil někdo jiný, aplikace vaše změny nepřepíše přes jeho. Zobrazí upozornění a vy rozhodnete, zda načtete novou verzi, nebo uložíte svoji.

Když má vaše skupina omezená oprávnění, uložíte jen údaje, které smíte měnit. Hodnoty, které nevidíte, zůstanou zachované.

## Editor: hlavní pole služby

| Sekce | Pole | Proč se používá | Co ovlivní / validace |
| --- | --- | --- | --- |
| Basic Identity | `service_id` | Stabilní business identifikátor služby. | URL, import/export, relationships, audit. Po vytvoření read-only. |
| Basic Identity | `title` | Čitelný název služby pro konzumenty a manažery. | Povinné. Zobrazuje se všude: katalog, detail služby, grafy, review. |
| Basic Identity | `service_type` | Rozlišuje business/technical/application nebo lokální typ služby. | Povinný select z reference data; ovlivňuje filtry a reporting. |
| Description | `summary` | Krátký popis do listu a karet. | Pomáhá vyhledávání a manažerské čitelnosti; doporučeno stručné. |
| Description | `detailed_description` | Delší popis fungování služby. | Zobrazuje se v detailu, pomáhá reviewerovi pochopit rozsah. |
| Description | `value_proposition` | Proč služba existuje a jakou hodnotu přináší. | Business orientace, vhodné pro manažera a konzumenta. |
| Description | `business_purpose` | Jaký business problém nebo outcome služba řeší. | Pomáhá portfolio a capability alignmentu. |
| Description | `service_features` | Klíčové funkce služby. | Vysvětluje, co uživatel získá; nemá být interní technický dump. |
| Description | `scope_text` | Co je a není v rozsahu služby. | Snižuje spory o očekávání, request odkazy a support. |
| Catalogue Access | `business_summary` | Business-friendly shrnutí pro katalog. | Viditelné v business view a catalogue browse. |
| Catalogue Access | `consumer_value` | Hodnota z pohledu uživatele. | Pomáhá konzumentovi rozhodnout, zda službu potřebuje. |
| Basic Identity | `lifecycle_stage_code` | Stav životního cyklu. | draft, design, active, retiring, retired. Povolené přechody jsou v další části. |
| Catalogue Access | `requestable` | Říká, zda lze službu požádat. | Pokud true, vyžaduje request channel a ideálně default offering/support. |
| Catalogue Access | `request_channel_type` | Typ kanálu pro požadavek: ITSM portal, email, form, external URL apod. | Readiness/publish gate pro requestable služby. |
| Catalogue Access | `request_channel_url` | Konkrétní odkaz na objednání nebo externí ticketing. | URL validace. Zobrazuje se jako request akce. |
| Catalogue Access | `target_audience_summary` | Textové shrnutí cílové skupiny. | Katalog, eligibility a business view. |
| Catalogue Access | `fulfillment_lead_time_text` | Očekávaná doba dodání. | Konzument ví, kdy službu dostane; ITIL request expectation. |
| Catalogue Access | `approval_required` | Zda request potřebuje schválení. | Vysvětluje request flow; může odkazovat na externí workflow. |
| Classification | `portfolio_group_code` | Zařazení služby do portfolia. | Portfolio detail, reporting, manažerské členění. |
| Classification | `security_classification` | Bezpečnostní klasifikace služby. | Governance, audience, exporty a bezpečnostní reporting. |
| Classification | `service_area` | Oblast služby. | Pomocné třídění, filtry a reporting. |
| Classification | `global_service_group_code` | Globální skupina služby. | Seskupení napříč portfolii a organizacemi. |
| Classification | `service_line_code` | Servisní linka. | Operational reporting, ownership a service delivery pohled. |
| Classification | `organizational_element_code` | Organizační prvek odpovědný za službu. | Reporting odpovědnosti a owner load. |
| Ownership | `service_owner` | Hlavní vlastník služby. | Readiness, owner load, Moje úkoly, escalation. |
| Ownership | `service_owner_email` | E-mail vlastníka. | Validuje se e-mail; používá se pro personalizaci a review assignment. |
| Ownership | `service_owner_org` | Organizace vlastníka. | Reporting odpovědnosti a eskalace. |
| Ownership | `vlastnik`, `vlastnik_org` | Lokální/sekundární owner pole. | Kompatibilita s českými zdroji a importy. |
| Ownership | `manager`, `manager_org` | Manažer nebo odpovědná manažerská jednotka. | Escalation, portfolio a governance review. |
| Availability | `sla_availability` | Dostupnost v procentech. | Číselné pole 0-100; readiness a detail služby. |
| Availability | `sla_restoration` | Obnova služby v čase. | SLA a support expectation. |
| Availability | `sla_delivery` | Doba dodání nebo fulfilment SLA. | Request expectation a catalogue view. |
| Availability | `available_on` / domains | Domény nebo prostředí, kde je služba dostupná. | Filtry, service_available_on vazební tabulka. |
| Governance / technical | `retired_note` | Důvod vyřazení nebo retirement poznámka. | Nutné pro retired/deprecated služby. |
| Governance / technical | `source_url` | Odkaz na zdrojovou evidenci. | Audit importu, CMDB, Confluence nebo EA vazba. |
| Governance / technical | `unit_of_measure`, `charging_basis` | Jednotka spotřeby a základ evidence nákladů. | Offering evidence a historická cost evidence. |
| Governance / technical | `rate_note`, `ordering_note`, `exclusions` | Doplňující obchodní a objednávkové poznámky. | Katalogové vysvětlení pro konzumenta a service ownera. |
| Governance / technical | `operational_notes_raw` | Raw provozní poznámky. | Audit/import; používat opatrně, ideálně strukturovat do support modelu. |
| Governance / technical | `sla_restoration_text`, `sla_delivery_text` | Textové SLA vysvětlení. | Když číselná hodnota nestačí nebo je SLA smluvní text. |
| Governance / technical | `customer_type`, `notes_json` | Strukturované nebo importní doplňky. | Raw/extended data; nemá nahrazovat běžná pole. |
| Raw / import | `prerequisites_json`, `dependencies_json`, `training_refs` | Importované JSON vazby nebo doplňková evidence. | Podklad pro převod do relationships, support nebo operational links. |
| Raw / import | `source_local_id`, `source_sp_id`, `source_etag` | Provenance z importu nebo SharePoint/externího zdroje. | Reconcile importů a audit zdrojových dat. |
| Raw / import | `is_stub`, `is_deleted`, `is_available_status_ambiguous` | Technické flagy kvality záznamu. | Admin/import diagnostika; běžný owner je obvykle neupravuje. |

## Životní cyklus

| Stav | V aplikaci | Kam může přejít |
| --- | --- | --- |
| `draft` | Koncept | design, active |
| `design` | Návrh, v seznamu se zobrazuje jako Koncept | draft, active |
| `active` | Aktivní | retiring, retired |
| `retiring` | Dobíhající | active, retired |
| `retired` | Vyřazená | retiring |

Přechod do stavu `active` je publikace a projde jen službě, která splňuje povinná pravidla nebo na ně má platnou výjimku. Nová služba je vždy koncept.

Starší názvy stavů z importů se převedou samy: planned a under_review na design, approved, live a published na active, deprecated na retiring.

## Podformuláře a kolekce služby

### SLA override

SLA override zpřesňuje SLA na úrovni služby nebo legacy variant evidence. Používá se, když hlavní SLA pole nestačí nebo je potřeba více SLA záznamů.

| Pole | Význam | Dopad | Validace |
| --- | --- | --- | --- |
| `legacy variant evidence` / `flavour_code` | Vazba SLA na historickou servisní variantu. | Detailní legacy variant expectation. | Musí patřit ke stejné službě. |
| `support_window_code` | Okno podpory: 8x5, 16x5, 24x7 apod. | Support a SLA pohled. | Reference data nebo text dle konfigurace. |
| `availability_pct` | Dostupnost v procentech. | SLA, readiness, detail služby. | 0-100. |
| `restoration_hours` | Obnova v hodinách. | Incident/restoration expectation. | Nezáporné číslo. |
| `delivery_days` | Doba dodání ve dnech. | Request fulfilment expectation. | Nezáporné číslo. |
| `sla_note_raw` | Textová poznámka SLA. | Audit a vysvětlení výjimky. | Volný text. |
| `priority_model_raw` | Priority model pro incidenty nebo požadavky. | Support a escalation kontext. | Volný/raw text. |

### Legacy variant evidence

Legacy variant evidence je historická kapacitní, nákladová nebo SLA varianta služby. Pro nové varianty se používá Service Offering; legacy evidence zůstává kvůli auditům, importům a exportům.

| Pole | Význam | Proč vyplnit | Validace / dopad |
| --- | --- | --- | --- |
| `flavour_code` | Interní identifikátor varianty. | Stabilní reference pro import/export. | Unikátní v kontextu služby. |
| `title` | Název varianty. | Konzument chápe rozdíl Standard/Premium/Enterprise. | Povinné pro čitelnost. |
| `service_unit` | Jednotka spotřeby: user, GB, instance, site. | Vysvětluje historickou cost evidence. | Volný text nebo reference. |
| `price_value` | Cena za jednotku. | Cost evidence a porovnání variant. | Číslo; prázdné znamená bez ceny/neznámé. |
| `currency_code` | Měna: CZK, EUR, USD. | Reporting a export. | Reference měn. |
| `billing_period_code` | Perioda účtování: monthly, annually, one-time. | Rozlišuje CAPEX/OPEX a očekávání konzumenta. | Reference period. |
| `initiation_cost` | Jednorázový zaváděcí náklad. | Pomáhá u služeb s onboarding nákladem. | Číslo. |
| `lifecycle_cost` | Náklad životního cyklu. | Manažerský TCO kontext. | Číslo. |
| `lifetime_years` | Očekávaná životnost varianty. | Portfolio a budgeting. | Číslo v letech. |
| `nations_rate` | Specifická sazba nebo JSON pro národní sazby. | Vhodné pro multi-nation/FMNs kontext. | Raw text/JSON, opatrně upravovat. |
| `dependency_text` | Text závislostí varianty. | Pokud se liší podle varianty. | Ideálně později převést do structured relationships. |
| `short_note` | Krátká poznámka do přehledu. | Vysvětlí variantu jednou větou. | Volný text. |
| `pricing_note_raw` | Podrobné historické cost/evidence podmínky. | Audit evidence a ruční import. | Raw text. |
| `delivery_note` | Poznámka k dodání. | Rozdíly v lead time mezi variantami. | Volný text. |
| `technical_note` | Technická poznámka varianty. | Rozdíly v parametrech nebo omezeních. | Volný text, ne pro business popis. |
| `display_order` | Pořadí zobrazení. | Nejdůležitější varianta může být nahoře. | Číslo. |
| `flavour_status_code` | Stav varianty. | Deprecated varianta zůstává viditelná pro audit, ale nemá být objednatelná. | Reference status. |
| `is_orderable` | Zda je varianta objednatelná. | Katalog a request expectation. | Pokud true, zkontrolovat request/offering vazbu. |

### Service Offerings

Offering je objednatelná nebo publikovatelná nabídka služby. Requestable služba má mít alespoň jeden default offering, jinak konzument neví, co přesně požaduje.

| Pole | Význam | Dopad | Validace |
| --- | --- | --- | --- |
| `offering_code` | Unikátní kód nabídky. | Import/export a stabilní reference. | Unikátní v rámci služby. |
| `title` | Název nabídky. | Zobrazuje se konzumentům. | Povinné pro čitelnost. |
| `description` | Popis nabídky. | Vysvětluje, co offering obsahuje. | Volný text. |
| `status` | draft, active, deprecated apod. | Řídí viditelnost a životní cyklus offeringu. | Reference status. |
| `requestable` | Zda lze tuto konkrétní nabídku požádat. | Request flow a katalog. | Pokud true, vyžaduje channel nebo service-level channel. |
| `approval_required` | Zda offering vyžaduje schválení. | Konzument ví, zda čeká approval. | Boolean. |
| `request_channel_type` | Typ kanálu pro offering. | Umožní různé kanály pro různé offeringy. | Reference nebo text. |
| `request_channel_url` | URL objednávkového kanálu. | Přímý odkaz na ITSM/formulář. | URL validace. |
| `lead_time_text` | Doba dodání offeringu. | Jasné očekávání konzumenta. | Text, např. 2 pracovní dny. |
| `support_tier_code` | Tier podpory. | Provozní očekávání a escalation. | Reference tier. |
| `is_default` | Výchozí nabídka služby. | Detail služby a objednání používají jako primární nabídku. | Requestable služba by měla mít právě jeden rozumný default. |
| `display_order` | Pořadí zobrazení. | Řízení pořadí v katalogu. | Číslo. |

### Relationships

Relationship popisuje vazbu služby na jinou službu. Bez těchto vazeb nefunguje dopadová analýza ani change/release rozhodování.

| Pole | Význam | Dopad | Validace |
| --- | --- | --- | --- |
| `from_service_id` | Zdrojová služba. | Kořen vztahu. | Aktuální služba nebo vybraná služba. |
| `to_service_id` | Cílová služba. | Na co služba závisí nebo s čím souvisí. | Nesmí být self-loop. |
| `relation_type` | Typ vazby: depends_on, prerequisite, underlying, replaces, related_to, provided_by. | Výklad dopadu v grafu a impact analysis. | Reference relation type. |
| `relation_label` | Krátký popis vazby. | Čitelný text pro uživatele. | Volitelný. |
| `relation_note` | Delší poznámka. | Vysvětlení složité závislosti. | Volný text. |
| `impact_mode` | Jak změna dopadne: hard_stop, degraded, none. | Impact analysis a change prioritizace. | Volit z definovaných hodnot. |
| `impact_level` | Závažnost dopadu: high, medium, low. | Risk a release rozhodnutí. | Reference/enum. |
| `pace_code` | Tempo změny: system of record, engagement, innovation apod. | Architektonická interpretace rizika. | Reference pace. |
| `is_verified` | Zda byla vazba ručně ověřena. | Důvěryhodnost dopadové analýzy. | Boolean. |
| `is_mandatory` | Zda je vazba povinná pro fungování služby. | Silnější impact při změně cílové služby. | Boolean. |
| `is_inferred`, `parse_confidence` | Vazba vznikla parserem/importem a má míru jistoty. | Admin pozná, co je potřeba ručně ověřit. | Audit/import, neupravovat bez kontroly. |

### C3 mapping

C3 mapping propojuje katalogovou službu s C3/capability entitou. Je to hlavní vazba mezi službou a capability coverage. Bez ní služba může být provozně popsaná, ale architektura neví, jakou schopnost podporuje.

| Pole | Význam | Co ovlivní | Validace |
| --- | --- | --- | --- |
| `c3_uuid` | UUID C3 entity. | Detail služby, detail C3, capability map, gaps/overlaps. | Musí existovat v C3 taxonomy. |
| `mapping_type_code` | Typ vazby: primary, supporting, enabling, dependent nebo lokální mapping type. | Výklad coverage a impact. | Reference mapping type. |
| `is_primary` | Zda je mapování primární. | Primary capability v Service listu a coverage. | Obvykle má být jeden hlavní primary mapping. |
| `mapping_note` | Poznámka, proč mapování existuje. | Audit a reviewer vysvětlení. | Volný text. |
| Preview mapping | Náhled dopadu mapování před uložením. | Ukáže capability, spiral, missing requirements a coverage delta. | `POST /api/v1/services/{id}/preview-mapping`. |

### Support model

Support model říká, kdo službu podporuje a jak. Requestable nebo live služba bez support modelu je governance riziko, protože konzument neví, co dělat při problému.

| Pole | Význam | Proč vyplnit | Validace |
| --- | --- | --- | --- |
| `offering_id` | Vazba na konkrétní offering, nebo null pro službu obecně. | Různé offeringy mohou mít různé support modely. | Offering musí patřit ke stejné službě. |
| `support_owner_name` | Vlastník podpory. | Odpovědnost za support. | Doporučené pro readiness. |
| `resolver_group` | Tým řešící incidenty/požadavky. | Provozní eskalace. | Doporučené pro requestable/live služby. |
| `support_hours_code` | Okno podpory. | Očekávání dostupnosti supportu. | Reference nebo text. |
| `support_channel` | Kanál podpory: ITSM, email, telefon, Teams. | Uživatel ví, kam hlásit problém. | Text/URL podle kanálu. |
| `review_cadence` | Periodicita review support modelu. | Continual improvement. | Text nebo reference. |
| `escalation_path` | Eskalační cesta. | Řízení závažných incidentů a manažerská eskalace. | Volný text. |
| `maintenance_window` | Okno plánované údržby. | Change/release plánování. | Volný text. |

### Audience policies

Audience policy definuje, kdo může službu nebo offering používat. Pomáhá zabránit tomu, aby konzument žádal službu, na kterou nemá nárok nebo která není určena pro jeho organizační skupinu.

| Pole | Význam | Dopad | Validace |
| --- | --- | --- | --- |
| `offering_id` | Vazba na offering nebo celou službu. | Specifická eligibility podle varianty. | Offering musí patřit ke stejné službě. |
| `audience_type` | Typ audience: Internal, External, Partner, Operations, End User, Application Teams. | Katalogové filtrování a request eligibility. | Reference nebo řízený text. |
| `business_unit` | Business unit nebo organizační oblast. | Řízení oprávněné skupiny. | Volný text/reference. |
| `region_code` | Region nebo země. | Geografická dostupnost a governance. | Reference regionů. |
| `eligibility_rule` | Pravidlo způsobilosti. | Vysvětluje, kdo službu může požadovat. | Psát lidsky, ne interní zkratkou. |
| `notes` | Doplňující poznámka. | Kontext pro výjimky a special cases. | Volný text. |

### Operational links

Operational links propojují službu s externími systémy. S3C Manager nemá nahradit ITSM, monitoring nebo Confluence; má na ně vést jasné odkazy v kontextu služby.

| Pole | Význam | Dopad | Validace |
| --- | --- | --- | --- |
| `offering_id` | Odkaz se vztahuje ke konkrétnímu offeringu nebo celé službě. | Přesnější kontext pro konzumenta nebo provoz. | Offering musí patřit ke stejné službě. |
| `link_type` | Typ odkazu: incident_dashboard, change_calendar, knowledge_base, support_doc, review_doc, cmdb apod. | Uživatel ví, kam odkaz vede. | Reference nebo řízený text. |
| `title` | Zobrazovaný název odkazu. | Čitelný text v detailu služby. | Povinné. |
| `url` | Cílová URL. | Otevírá externí systém. | URL validace. |
| `sort_order` | Pořadí zobrazení. | Nejdůležitější odkazy nahoře. | Číslo. |

## Nová služba

Tlačítko **Nová služba** je nahoře na každé stránce. Průvodce má kroky Identita, Popis a hodnota, Přístup a objednávání, Klasifikace, Vlastnictví, SLA a dostupnost, C3 mapování a Přehled. Krok C3 se zobrazí jen se zapnutým modulem C3.

Povinné je ID, název a typ služby. Ostatní doplníte později v editoru. Rozepsaný průvodce se ukládá v prohlížeči, takže se k němu můžete vrátit.

## Historie změn služby

| Sloupec | Význam | Proč se používá | Zdroj |
| --- | --- | --- | --- |
| Čas | Kdy změna proběhla. | Audit a troubleshooting. | `performed_at` / `changed_at`. |
| Akce | Create, update, delete nebo podobná operace. | Rozlišuje typ zásahu. | `action`. |
| Entita / pole | Co bylo změněno. | Reviewer vidí konkrétní dopad. | `changed_fields`. |
| Uživatel | Kdo změnu provedl. | Accountability. | `performed_by` / `changed_by`. |
| Old/new value | Původní a nová hodnota nebo JSON diff. | Auditní důkaz. | `old_value`, `new_value`, `new_values`. |
| Client IP | Odkud změna přišla. | Bezpečnostní audit. | `client_ip`. |

## Readiness pravidla navázaná na službu

| Pravidlo | Pole / vazba | Proč blokuje | Jak opravit |
| --- | --- | --- | --- |
| Service has owner | `service_owner`, `service_owner_email`, role assignments. | Bez ownera není odpovědnost ani escalation. | Doplnit ownera a e-mail. |
| Service has offering | `service_offering`. | Konzument neví, co může získat. | Přidat offering a nastavit default. |
| Service has lifecycle | `lifecycle_stage_code`. | Nejde řídit publikaci, revize ani vyřazení. | Nastavit správný stav. |
| Requestable service has channel | `requestable`, `request_channel_type`, `request_channel_url`. | Uživatel neví, kde službu požádat. | Doplnit channel nebo vypnout requestable. |
| Service has SLA/support | SLA pole, `service_sla`, support model. | Provozní očekávání nejsou jasná. | Doplnit SLA a support model. |
| Service has primary capability mapping | `service_c3_mapping`. | Coverage a FMN/C3 pohled nevidí, co služba pokrývá. | Přidat C3 mapping s primary flag. |
| Dependencies classified | `service_relation`, impact fields. | Změna služby nemá dopadový kontext. | Doplnit relation_type, impact_mode, impact_level a verified. |
| Review date exists | `next_review_due_at`, governance review. | Služba nemá pravidelnou kontrolu. | Nastavit review cadence nebo vytvořit review. |

## API a databázové vazby

| Oblast | API | DB / model | Poznámka |
| --- | --- | --- | --- |
| Service list/detail | `GET /api/v1/services`, `GET /api/v1/services/{id}` | `service_catalog` | Hlavní službový záznam. |
| Update service | `PUT /api/v1/services/{id}` | `service_catalog` | Zápis hlavních polí služby. |
| Domains | `PUT /api/v1/services/{id}/domains` | `service_available_on` | Dostupnost na doménách. |
| Roles | `GET/PUT /api/v1/services/{id}/roles` | `service_role_assignment` | Owner/steward/reviewer vazby. |
| Legacy variant evidence | `/api/v1/flavours` | `service_flavour` | Historická cost/variant evidence. |
| SLA | `/api/v1/services/{id}/sla` | `service_sla` | SLA override a summary. |
| Offerings | `/api/v1/services/{id}/offerings` | `service_offering` | Requestable nabídky. |
| Support | `/api/v1/services/{id}/support-model` | `service_support_model` | Resolver/support model. |
| Audience | `/api/v1/services/{id}/audience` | `service_audience_policy` | Eligibility a audience. |
| Operational links | `/api/v1/services/{id}/operational-links` | `service_operational_link` | Externí systémy. |
| Relationships | `/api/v1/relations` | `service_relation` | Impact a Vazby. |
| C3 mapping | `/api/v1/services/{id}/preview-mapping`, `/api/v1/taxonomy/mapping/{id}` | `service_c3_mapping`, `c3_taxonomy` | Capability coverage a C3/FMNs vazby. |
| Historie změn | `GET /api/v1/services/{id}/history` | `platform.audit_log` | Audit změn. |

## Typické scénáře práce se službou

1. Najděte službu v `/catalogue` nebo `/services/list`.
2. V detailu služby ověřte ownera, business summary, lifecycle, readiness, offering a support.
3. Pokud je služba blocked, otevřete editor a jděte podle červených/oranžových badge v sub-nav.
4. Requestable službě doplňte request channel, default offering, lead time, support model a audience.
5. Live službě doplňte dependency classification, SLA, review cadence a operational links.
6. Capability/C3 relevantní službě přidejte primary C3 mapping a zkontrolujte preview dopadu.
7. Před publish, lifecycle transition nebo retirement spusťte readiness a impact analysis.
8. Po review zapište decision nebo exception tak, aby audit později pochopil důvod.

## Časté chyby u služeb

| Chyba | Proč vadí | Jak opravit |
| --- | --- | --- |
| Služba má technický název bez consumer value. | Konzument a manažer nepochopí, proč služba existuje. | Doplnit title, summary, consumer_value a business_purpose lidským jazykem. |
| Requestable je zapnuté, ale chybí request URL. | Konzument nemá kam jít. | Doplnit request_channel_type a request_channel_url nebo requestable vypnout. |
| Chybí default offering. | Uživatel neví, co je primární nabídka služby. | V offerings označit jednu aktivní nabídku jako default. |
| Owner je text, ale nemá e-mail nebo roli. | Moje úkoly a review assignment nemusí fungovat. | Doplnit service_owner_email a service_role_assignment. |
| Dependencies jsou v raw textu, ne ve relationships. | Impact analysis vazby neuvidí. | Převést dependencies_json/raw text do strukturovaných relationships. |
| C3 mapping existuje, ale není primary. | Coverage a Service list nemusí správně ukázat hlavní capability. | Nastavit primary mapping a doplnit mapping_note. |
| Retired služba nemá retired_note. | Není jasné, proč zmizela nebo čím byla nahrazena. | Doplnit retired_note, replacement relationship a decision. |
