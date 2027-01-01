# Připravenost, revize a rozhodnutí

Governance část odpovídá na otázku, zda je služba dostatečně popsaná, provozně připravená, architektonicky navázaná a schválená pro další lifecycle krok.

## Teoretický význam governance

Governance v S3C Manageru není byrokracie pro potvrzení formuláře. Je to auditovatelný mechanismus, který chrání katalog před tím, aby obsahoval “živé” služby bez ownera, request modelu, SLA, supportu, capability mapování, evidence rizik nebo vysvětlených výjimek. V praxi je to mezivrstva mezi service portfolio managementem, ITSM provozem, enterprise architekturou a projektovým/change řízením.

Dobrá governance říká: co služba je, kdo za ni odpovídá, zda ji lze publikovat, proč byla schválena, jaké riziko bylo přijato a kdy se má znovu ověřit. S3C Manager tím nenahrazuje ticketing ani CAB workflow v ITSM nástroji; dává jim srozumitelný kontext služby, capability a C3/FMN vazeb.

> **Procesní vazba:** ITIL 4 pracuje se service value systemem, guiding principles, governance a continual improvement. S3C Manager tyto principy převádí do praktických front: readiness, reviews, decisions, owner load a readiness and governance signals. TOGAF doplňuje architektonický kontext capability a impactu, PMI/PMBOK doplňuje rozhodování nad hodnotou, rizikem a změnou.

## Vazba na rámce a standardy

| Rámec | Co říká | Jak se promítá v S3C Manageru | Odkaz |
| --- | --- | --- | --- |
| ITIL 4 | Service management, service value system, guiding principles, governance, continual improvement. | Readiness gate, reviews, service catalogue kvalita, owner accountability, continual improvement fronty. | [PeopleCert ITIL 4 Foundation](https://www.peoplecert.org/products/ITIL-4/itil-4-foundation) |
| ITIL practice model | Practice má účel, role, informace, technologie, metriky a zlepšování. | Readiness pravidla mají title/why/how/evidence; review má assigned_to, due_at a decision. | [AXELOS ITIL practice guide reader manual](https://uat2.axelos.com/resource-hub/practice/readers-manual-itil-4-practice-guide) |
| TOGAF | Enterprise Architecture má sjednocovat metody, komunikaci, architektonické rozhodování a capability plánování. | Capability coverage, C3 mapping, impact analysis a architektonické decisions. | [The Open Group TOGAF Standard](https://publications.opengroup.org/standards/togaf) |
| TOGAF Business Capabilities | Business capability je stabilní stavební prvek business architektury. | Governance kontroluje, zda služba pokrývá capability a zda nejsou gaps/overlaps. | [TOGAF Series Guides](https://www.opengroup.org/togaf/series-guides) |
| PMI / PMBOK | Projektové řízení má spojovat práci s hodnotou, stakeholdery, rizikem, změnou a governance. | Decision log, deferred/exception decisions, impact před lifecycle/change krokem. | [PMI PMBOK Guide](https://www.pmi.org/pmbok-guide-standards/foundational/pmbok) |
| NATO FMN | FMN je řízený rámec lidí, procesů a technologií pro mission networks. | C3/FMN baseline, capability readiness, TIN vazby a spiral coverage. | [NATO FMN public portal](https://coi.nato.int/FMNPublic/SitePages/Home.aspx) |

## Route mapa governance

| Route | Účel | Zapisuje data? | Typický uživatel |
| --- | --- | --- | --- |
| `/operations` | Souhrn: co čeká na zásah v celém řízení. | Ne, odkazuje na konkrétní stránky. | Manažer, administrátor, vlastník služby. |
| `/operations/readiness` | Připravenost: služby podle pravidel a výjimky. | Ano, administrátor zapisuje výjimky. | Vlastník, posuzovatel, administrátor. |
| `/operations/reviews` | Review board pro služby. | Ano, vytváří reviews a mění jejich status přes modal. | Reviewer, owner, governance tým. |
| `/operations/decisions` | Decision log a ruční záznam rozhodnutí. | Ano, zapisuje governance_decision. | Reviewer, manažer, auditor. |
| `/operations#owner-load` | Zátěž vlastníků v Souhrnu. Starší adresa `/operations/owner-load` sem přesměruje. | Ne, vlastník se mění v editoru služby. | Manažer, administrátor. |
| `/services/{id}` | Detail služby: pohled na readiness, decisions a vazby. | Ne v business detailu; edituje se přes `/edit`. | Všechny role. |
| `/services/{id}/edit` | Oprava polí, která governance blokují. | Ano, mění službu, offeringy, support, SLA, C3 mapping. | Editor, owner, admin. |

## Souhrn

Záložka Řízení → **Souhrn** (`/operations`) je pro poradu nebo ranní kontrolu. Na rozdíl od Přehledu ukazuje i rozhodnutí, zátěž vlastníků a kvalitu dat.

| Panel | Co ukazuje |
| --- | --- |
| Blokery připravenosti | Služby, které nejde publikovat bez opravy nebo výjimky. |
| Revize | Otevřené revize podle termínu. |
| Rozhodnutí | Poslední rozhodnutí a odklady. |
| Zátěž vlastníků | Kdo má nejvíc služeb a po termínu. Kliknutím zobrazíte jeho služby. |
| Import a kvalita dat | Chybějící údaje a vazby z importů. |
| Nejnižší připravenost | Služby s nejméně vyplněnými údaji. |

## Připravenost

![Připravenost služeb](../../../frontend/public/img/help/cs/readiness.webp)

Záložka **Připravenost** ukazuje, které služby splňují pravidla pro publikaci. Koncept uložíte i s chybějícími údaji, publikovat ho nejde.

| Dlaždice | Význam |
| --- | --- |
| Blokováno | Nesplněné aspoň jedno povinné pravidlo. Začněte tady. |
| Varování | Nesplněná jen nepovinná pravidla. Publikaci nebrání. |
| Připraveno | Všechna zapnutá pravidla splněná. |
| Končící výjimky | Výjimky, které skončí do 30 dnů. |

Kliknutím na dlaždici přepnete seznam. Po výběru služby je vpravo vysvětlení: co chybí, proč na tom záleží a jak to opravit. **Opravit pravidlo** otevře správnou část editoru.

Výpočet zahrnuje i vyřazené služby.

## Readiness pravidla

| Rule key | Co kontroluje | Proč je důležité | Oprava |
| --- | --- | --- | --- |
| `service_has_owner` | Služba má aktivního ownera nebo owner assignment. | Bez ownera není accountability, eskalace ani review odpovědnost. | V editoru doplnit Ownership a ideálně e-mail. |
| `service_has_offering` | Služba má alespoň jeden offering nebo legacy variant evidence. | Katalogová služba musí říkat, co lze konzumovat nebo požádat. | Doplnit Service Offerings nebo ověřit legacy evidence. |
| `service_has_lifecycle_stage` | Služba má lifecycle stage/state. | Bez lifecycle není jasné, zda jde o draft, live, deprecated nebo retired službu. | Nastavit lifecycle v editoru podle povolených přechodů. |
| `service_has_primary_capability_mapping` | Služba má primární capability/C3 mapping. | Bez mapování nelze řídit capability coverage, gaps ani impact. | Doplnit C3 mapping a označit primary. |
| `service_has_complete_primary_capability` | Primární capability má dostatečnou C3 evidence. | Mapping na neúplnou capability může vypadat správně, ale nedává architektonickou jistotu. | Doplnit applications, data objects, TIN nebo C3 service links. |
| `service_has_sla` | Služba má SLA, dostupnost, restoration, delivery nebo SLA záznam. | ITIL service level management potřebuje měřitelná nebo vysvětlená očekávání. | Doplnit SLA pole, SLA override nebo výjimku. |
| `service_has_dependency_classification` | Závislosti jsou klasifikované. | Change enablement a impact analysis potřebují vědět, zda je vazba kritická. | Doplnit relation type, criticality, mandatory nebo notes. |
| `service_has_relations` | Služba má relevantní upstream/downstream vztahy. | Bez vztahů se změna služby jeví izolovaně, i když izolovaná není. | Doplnit relationships v editoru. |
| `service_has_review_date` | Služba má next review due nebo review odpovědnost. | Evidence bez review stárne a ztrácí důvěryhodnost. | Doplnit review owner/date nebo založit governance review. |
| `requestable_service_has_offering evidence` | Legacy pravidlo pro cost evidence u requestable služby. | Konzument a manažer musí chápat nákladový nebo provozní dopad requestu. | Doplnit offering evidence, cost note nebo časově omezenou výjimku. |

## Výjimka z pravidla

Výjimka povolí publikaci i přes nesplněné pravidlo. Platí pro jednu službu a jedno pravidlo. Schvaluje a ruší ji **jen administrátor**, editor o ni musí požádat.

1. Administrátor otevře Řízení → Připravenost a vybere službu.
2. Vpravo pod nesplněným pravidlem klikne na **Výjimka**.
3. Napíše důvod a datum konce. Datum musí být v budoucnosti.

Po datu konce pravidlo zase platí a služba se vrátí mezi blokované. Každá výjimka i její zrušení je v záznamech změn.

> Výjimku bez data konce používejte jen výjimečně. Nikdo se k ní pak nevrátí.

## Governance Reviews

Reviews na `/operations/reviews` jsou pracovní workflow pro posouzení služby. Board není drag-drop. To je záměr: governance stav se nesmí měnit bez rationale a bez pre-flight readiness kontroly. Každá akce má projít modalem.

| Pole / akce | Možnosti | Proč se používá | Dopad |
| --- | --- | --- | --- |
| `service_id` | Service picker nebo text ID. | Určuje, kterou službu reviewer posuzuje. | Review i decision se vážou na službu. |
| `review_type` | `publish`, `owner_review`, `coverage_review`, případně lokální typ. | Reviewer ví, jaký druh kontroly má provést. | Ovlivní decision_type a auditní interpretaci. |
| `assigned_to` | E-mail nebo user picker. | Personalizace Moje úkoly a odpovědnost reviewera. | Špatný e-mail znamená, že reviewer review nemusí vidět. |
| `due_at` | Datum. | Termín pro governance rozhodnutí. | Po termínu se objeví v Přehledu a v Revizích. |
| Lane Requested | pending/requested. | Review bylo vyžádáno, ale ještě nezačalo. | Reviewer má kliknout Start nebo vrátit zadavateli. |
| Lane In review | in_review. | Reviewer aktivně posuzuje službu. | Ukazuje práci v běhu. |
| Lane Decision needed | deferred nebo čekající rozhodnutí. | Review čeká na manažerské rozhodnutí nebo výjimku. | Vyžaduje rationale a často expires_at. |
| Lane Closed | approved, rejected, cancelled. | Workflow je uzavřený. | Záznam má být dohledatelný v decision logu. |
| Pre-flight readiness check | GET na readiness summary při otevření modalu. | Reviewer vidí aktuální blockery bez změny dat. | Side-effect-free kontrola před rozhodnutím. |
| `rationale` | Textové odůvodnění. | Vysvětluje schválení, zamítnutí nebo defer. | Povinné pro rejected/deferred; doporučené vždy. |
| `evidence` | Text, odkaz, číslo jednání, dokument. | Dává reviewerovi auditní důkaz. | Ukládá se do decision nebo související evidence. |
| `defer_expires_at` | Datum. | Odložené rozhodnutí musí mít konec. | Bez expirace se defer mění na skrytou výjimku. |

## Decision Log

Decision log na `/operations/decisions` je auditní paměť governance. Má odpovědět na otázku: kdo a proč dovolil, odmítl, odložil nebo zrušil další krok služby. Nepoužívejte ho jako obecné poznámky; každé rozhodnutí má mít jasný typ, výsledek a rationale.

| Pole | Možnosti / formát | Význam | Vazba |
| --- | --- | --- | --- |
| `service_id` | Existující služba. | Objekt rozhodnutí. | `service_catalog`, detail služby. |
| `decision_type` | `publish_approval`, `deferral`, `risk_acceptance`, lifecycle/mapping typy. | Rámec rozhodnutí. | Review, readiness, lifecycle, capability governance. |
| `decision` | `approved`, `rejected`, `deferred`, `cancelled`. | Výsledek rozhodnutí. | Může odblokovat nebo vrátit workflow. |
| `rationale` | Text. | Proč bylo rozhodnuto právě takto. | Povinné pro rejected/deferred, doporučené pro approved. |
| `evidence` | Text/URL/reference. | Důkaz, zápis, link na schválení nebo ticket. | Auditní transparentnost. |
| `decided_by` | Uživatel/e-mail. | Kdo rozhodl. | Accountability a audit. |
| `decided_at` | Timestamp. | Kdy rozhodnutí vzniklo. | Timeline služby a audit. |
| `expires_at` / defer expiry | Datum, pokud je relevantní. | Časová hranice dočasného rozhodnutí. | Readiness exceptions, deferred review. |

## Zátěž vlastníků

Panel v Souhrnu ukazuje, kolik služeb a otevřené práce má každý vlastník. Přímý odkaz na jednoho člověka je `/operations?owner=e-mail#owner-load`. Když je někdo přetížený, změňte vlastníka v editoru služby v části Vlastnictví a podpora.

## Readiness signals a action queue signals

Readiness and governance signals je manažerská syntéza. Neříká jen “někde je chyba”, ale seskupuje signály podle typu rizika. Hodí se pro portfolio review a continual improvement backlog.

| Riziko | Typický zdroj | Co znamená | Doporučený postup |
| --- | --- | --- | --- |
| Readiness blockers | Readiness summary. | Služby nejsou připravené pro publish/review. | Opravit pole nebo založit výjimku s expirací. |
| Overdue reviews | Governance reviews. | Rozhodování se zpožďuje, evidence stárne. | Přiřadit reviewera, rozhodnout, deferovat. |
| Missing owners | Owner assignments. | Neexistuje odpovědná osoba. | Doplnit service ownera a review ownera. |
| Capability gaps | Capability coverage/gaps. | Schopnost není pokrytá službou nebo ready službou. | Mapovat službu, založit službu, zapsat decision. |
| Overlaps | Capability overlaps, capability overlap. | Možná duplicita služeb nebo nákladů. | Spustit konsolidaci nebo zapsat zdůvodněnou redundanci. |
| Deprecated dependency | Impact analysis, service relations. | Živá služba závisí na deprecated/retired službě. | Naplánovat migraci a change communication. |
| Expiring exceptions | Readiness exceptions. | Dočasně přijaté riziko se vrátí. | Před expirací buď opravit, nebo znovu rozhodnout. |

## Role v governance procesu

| Role | Co sleduje | Co zapisuje | Čemu se má vyhnout |
| --- | --- | --- | --- |
| Service owner | Readiness vlastních služeb, owner load, overdue review. | Doplňuje údaje v editoru, žádá o revizi a o výjimku. | Nenechávat službu live bez supportu, offeringu a SLA. |
| Reviewer | Review board, pre-flight readiness, detail služby a impact. | Approve/reject/defer přes modal, decision rationale. | Měnit status bez odůvodnění nebo mimo modal. |
| Manažer | Souhrn, mezery ve schopnostech, zátěž vlastníků, rozhodnutí. | Zapisuje rozhodnutí o riziku a prioritách. Výjimku za něj uloží administrátor. | Řešit jen počet služeb bez kvality údajů. |
| Architekt | Capability coverage, C3 mapping, graph a impact. | Doporučuje mapping, opravuje C3 vazby, zapisuje architektonické decision. | Mapovat službu na příliš obecnou capability jen kvůli zelenému KPI. |
| Administrátor | Pravidla, číselníky, uživatelé, záznamy změn. | Schvaluje a ruší výjimky, spravuje číselníky, role a nastavení. | Obcházet řízení přímou úpravou databáze. |

## API a DB vazby

| API / DB | Použití | Co ukládá / vrací | Poznámka |
| --- | --- | --- | --- |
| `GET /api/v1/dashboard/work-queue` | Pracovní fronta na Přehledu. | Počty, blokace, termíny, neověřené vazby. | `mine=true` vrátí jen vlastní práci. |
| `GET /api/v1/dashboard/summary` | Souhrn. | Total, ready, blocked, overdue, gaps. | Read-only agregace. |
| `GET /api/v1/governance/owner-load` | Owner load overview/detail. | Owner score, counts, workload. | Query `owner` pro detail. |
| `GET /api/v1/governance/owner-load/assignments` | Detail ownera. | Role assignments a služby. | Oprava probíhá v service editoru. |
| `GET /api/v1/readiness/summary` | Readiness gate a review pre-flight. | Counts, groups, rules, exceptions. | GET musí být side-effect-free. |
| `POST /api/v1/readiness/services/{id}/exceptions` | Výjimka k pravidlu. | rule_key, reason, expires_at. | Jen administrátor. |
| `GET/POST /api/v1/governance/reviews` | Review board a request review. | Reviews, service_id, review_type, assigned_to, due_at. | POST zakládá pending review. |
| `PATCH /api/v1/governance/reviews/{id}` | Změna review statusu. | in_review, approved, rejected, deferred, cancelled. | Status měnit přes modal. |
| `GET/POST /api/v1/governance/decisions` | Decision log. | decision_type, decision, rationale, evidence. | Auditní stopa rozhodnutí. |
| `readiness_rule` | Konfigurace pravidel. | rule_key, severity, blocking, title_text, why_text, howto_text, evidence_hint. | Governance artefakt, ne frontend copy. |
| `readiness_exception` | Výjimky. | service_id, rule_key, reason, expires_at, approved_by. | Časově omezené přijetí rizika. |
| `governance_review` | Review workflow. | service_id, review_type, status, assigned_to, due_at. | Napájí Moje úkoly. |
| `governance_decision` | Decision log. | service_id, decision_type, decision, rationale, decided_by. | Historie rozhodnutí v detailu služby. |
| `service_role_assignment` | Owner load a Moje úkoly. | Role člověka ke službě. | Nutná kvalita email/display_name. |

## Typické scénáře

### Služba je blocked před publish

1. Otevřete `/operations/readiness` a vyberte službu v Blocked frontě.
2. Přečtěte What/Why/How pro primární pravidlo.
3. Otevřete editor služby a doplňte chybějící sekci.
4. Vraťte se do readiness gate a ověřte, že blocker zmizel.
5. Teprve potom založte nebo dokončete governance review.

### Reviewer schvaluje službu s rizikem

1. Otevřete review card v `/operations/reviews`.
2. Při otevření modalu zkontrolujte pre-flight readiness.
3. Pokud riziko neblokuje nebo je akceptovatelné, zapište rationale.
4. U deferred rozhodnutí nastavte expiraci.
5. Ověřte výsledek v `/operations/decisions`.

### Manažer řeší přetíženého ownera

1. Otevřete Řízení → Souhrn a panel Zátěž vlastníků.
2. Vyberte ownera z TOP 10 nebo vyhledáním.
3. Seřaďte služby podle lifecycle a review due.
4. U kritických služeb ověřte, zda má owner reálnou kapacitu.
5. Přerozdělte role v service editoru a zapište rozhodnutí, pokud jde o governance změnu.

### Capability gap má být dočasně akceptovaný

1. Otevřete `/capabilities?view=gaps` a zjistěte, která capability chybí.
2. Zkontrolujte, zda neexistuje služba s chybným mappingem.
3. Pokud gap zůstává, zapište governance decision typu risk_acceptance.
4. Do rationale napište, proč je gap dočasně přijatelný a kdo jej vlastní.
5. Nastavte review termín nebo navazující projektový úkol mimo S3C Manager.

## Časté chyby

| Chyba | Dopad | Správný postup |
| --- | --- | --- |
| Výjimka bez expirace. | Dočasné riziko se stane trvalým a ztratí se tlak na opravu. | Každou výjimku časově omezit nebo naplánovat review. |
| Approved bez rationale. | Budoucí reviewer nepochopí, proč služba prošla. | Psát krátké, ale konkrétní odůvodnění i pro schválení. |
| Review status změněný mimo modal. | Chybí pre-flight a decision preview. | Status měnit jen přes review action modal. |
| Readiness se čte jako absolutní pravda. | Pravidlo může minout specifický kontext služby. | Pokud je pravidlo neaplikovatelné, použít výjimku s důvodem a expirací. |
| Owner load se ignoruje. | Jedna osoba drží příliš mnoho kritických služeb. | Pravidelně kontrolovat owner distribution a role assignments. |
| Capability gap se řeší jen založením služby. | Vzniká služba bez reálného procesu nebo ownera. | Nejprve ověřit existující služby, mapping a governance rozhodnutí. |
| Decision log se používá jako poznámkový blok. | Rozhodnutí ztrácí auditní hodnotu. | Zapisovat jen skutečná rozhodnutí s typem, výsledkem, důvodem a dopadem. |

## Vazby na další kapitoly

- **[03 Přehled a úkoly](03-cocpit.md)** — ukazuje governance signály v denní pracovní ploše a Moje úkoly.
- **[04 Služby](04-services.md)** — vysvětluje, která pole v editoru opravují readiness blockery.
- **[05 Capabilities a C3](05-capabilities_c3.md)** — popisuje coverage, gaps, overlaps a Mapa schopností state.
- **[10 Analýzy](10-analysis.md)** — ukazuje, jak před rozhodnutím spustit graph a impact analysis.
- **[11 API](11-api.md)** — popisuje governance, readiness a decision endpointy pro integrace.
