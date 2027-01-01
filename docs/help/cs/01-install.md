# Instalace, prvotní wizard a provozní předpoklady

Instalace připravuje databázi, první administrátorský účet, moduly a volitelná seed/import data. Je to jediná část aplikace, která je dostupná ještě před běžným přihlášením, proto musí být chráněna instalačním stavem a setup tokenem.

## Teoretický smysl instalátoru

V enterprise nástroji není instalátor jen technický formulář. Určuje výchozí identitu instance, bezpečnostní režim, databázovou konektivitu, první účet s odpovědností a volbu modulů. Z pohledu ITIL je to přechod ze stavu deployment do stavu ready for operation. Z pohledu governance vytváří první auditovatelný základ, na kterém stojí správa služeb, capabilities a C3 evidence.

## Požadavky na prostředí

| Oblast | Minimum | Doporučeno | Proč je to důležité |
| --- | --- | --- | --- |
| CPU | 2 vCPU | 4 vCPU | Frontend, middleware a PostgreSQL běží souběžně, import a grafy umí CPU zatížit. |
| RAM | 4 GB | 8 GB a více | PostgreSQL, Next.js runtime a importní dry-run potřebují paměť pro větší CSV/JSON/XLSX. |
| Disk | 10 GB | 20 GB a zálohovací prostor | DB, uploady, exportní bundly, logy a backupy. |
| Docker | Docker Engine 24+, Compose v2.20+ | Aktuální stabilní verze | Standardní produkční i lokální běh aplikace. |
| Bez Dockeru | Node.js 20.9+, PostgreSQL 16+ | Node.js podle lockfile, PostgreSQL 16+ | Lokální vývoj nebo integrace mimo compose. |
| Prohlížeč | Aktuální Chrome/Edge/Firefox/Safari | Chrome nebo Edge pro administrátory | Instalátor používá moderní formuláře, upload více souborů a klientskou validaci importních CSV. |
| Síť | HTTP lokálně | HTTPS přes reverse proxy | Produkční cookies, SSO a externí odkazy vyžadují důvěryhodnou veřejnou URL. |
| Reverse proxy | Není nutná pro lokální běh | Nginx, Traefik nebo firemní ingress s TLS | Ovlivňuje `base_url`, SSO callbacky, secure cookies a odkazy v notifikacích. |
| Secrets | `JWT_SECRET`, DB heslo | Souborové secrets nebo vault | Chybná správa secretů ohrožuje přihlášení i databázi. |
| Práva k souborům | Zápis do upload/storage složky | Dedikovaný volume s backupem | Importy, exporty, instalační upload a budoucí evidence příloh potřebují konzistentní mount. |
| Zálohy | Ručně před produkční instalací | Automatický backup DB i upload volume | Repair, seed a import jsou zápisové operace. Bez zálohy nejde bezpečně vracet stav. |

## Instalační wizard: 12 obrazovek

Aktuální instalátor je průvodce přes 12 kroků. Není to jen série formulářů: každý krok snižuje jiné riziko. Nejdříve vysvětlí účel aplikace a vybere jazyk prostředí, potom ověří stav instance a setup token, nastaví identitu aplikace, zkontroluje secrety a databázi, vytvoří prvního administrátora, zapne moduly, připraví data, provede importní preview, spustí instalaci a nakonec zobrazí provozní summary.

- **01 Welcome:** 01 Welcome Popis aplikace, účel S3C Manageru a výběr CZE/ENG prostředí.
- **02 Setup token:** 02 Setup token Stav instance, setup token, start a reset instalačního běhu.
- **03 Configuration:** 03 Configuration Název, veřejná URL, timezone, storage path a HTTPS režim.
- **04 Secrets:** 04 Secrets Kontrola JWT, DB credentials a bezpečnostních předpokladů.
- **05 Admin:** 05 Admin První lokální administrátor a pravidla hesla.
- **06 Connectivity:** 06 Connectivity Ověření PostgreSQL, zápisu a platform schema.
- **07 Modules:** 07 Modules Povinný Service Catalogue Core a volitelný C3 Taxonomy.
- **08 Data plan:** 08 Data plan Povinné reference, volitelná business data a demo data.
- **09 Upload:** 09 Upload První nahrání CSV, XLSX nebo JSON souborů.
- **10 Preview:** 10 Preview Klientské preview sloupců, řádků, chyb a warningů.
- **11 Execute:** 11 Execute Finální zápis instalace, seed, import a log průběhu.
- **12 Summary:** 12 Summary Výsledek, verze, schema, moduly a importní statistiky.

## Detail jednotlivých obrazovek instalátoru

### Welcome / popis aplikace a jazyk

První obrazovka slouží k orientaci. Uživatel vidí, k čemu S3C Manager slouží, proč aplikace existuje jako governance cockpit nad službami, capability, C3/FMN vazbami a readiness, a vybere si výchozí prostředí CZE nebo ENG. Setup token se zde nezadává, aby úvod nebyl bezpečnostně-technický hned v prvním kroku.

#### Co uživatel vidí

- Stručný popis, že aplikace je service governance a rozhodovací cockpit.
- Volbu prostředí `CZE` nebo `ENG`.
- Tlačítko pokračovat na technický instalační krok.

#### Co obrazovka ovlivní

- Nastaví locale cookie pro další kroky instalace.
- Neprovádí zápis do databáze ani nespouští install lock.
- Snižuje riziko, že admin začne instalaci bez pochopení účelu aplikace.

| Pole / volba | Význam | Validace | Dopad |
| --- | --- | --- | --- |
| Application description | Vysvětluje účel S3C Manageru. | Read-only text. | Nastaví správný mentální model před instalací. |
| Application environment | Volba CZE nebo ENG prostředí. | Povoleno jen `cs` a `en`. | Ovlivní jazyk instalátoru a výchozí locale cookie. |

### Setup token / stav instance

Druhá obrazovka je technický gate. Zobrazuje aktuální stav instance, app/schema verzi, DB chyby, repair/upgrade mód a pole setup token. Teprve zde se spouští instalační běh přes `POST /api/v1/install/start`.

| Pole / volba | Význam | Validace | Dopad |
| --- | --- | --- | --- |
| Install status | Detekovaný stav instance. | Čte server. | Rozhoduje, zda se má zobrazit wizard, login nebo repair režim. |
| Install locked | Informace, že instalaci nelze znovu spustit bez resetu nebo repair. | Čte server. | Chrání produkční instanci před opakovaným bootstrapem. |
| Setup token | Tajný token pro zápisové kroky před přihlášením. | Musí odpovídat serverové konfiguraci. | Bez tokenu nelze bezpečně volat start, config, admin bootstrap, execute ani reset. |
| Reset stuck install | Vrátí rozpracovanou instalaci do opravitelného stavu. | Vyžaduje setup token. | Může změnit instalační stav, proto patří jen administrátorovi. |

### Configuration / identita instance

Tato obrazovka pojmenuje instanci a nastaví hodnoty, které později uvidí uživatelé, osobní fronty, exporty, SSO a integrační systémy. V ITIL logice je to základ pro service catalogue jako oficiální zdroj informací, protože odkazy a časy musí být konzistentní napříč organizací.

| Pole / volba | Co zadat | Co ovlivní | Typická chyba |
| --- | --- | --- | --- |
| `app_name` | Čitelný název instance, např. S3C Manager. | Branding v UI, helpu, notifikacích a exportech. | Ponechání obecného názvu, když běží více instancí. |
| `base_url` | Veřejná URL, ze které uživatelé reálně aplikaci otevírají. | Osobní fronty, odkazy v rozhodnutích, SSO callbacky, exportní linky. | Vyplnění localhost v produkci nebo HTTP místo HTTPS. |
| `timezone` | Výchozí časová zóna, např. `Europe/Prague`. | Review termíny, expirace výjimek, auditní timeline a due dates. | UTC bez domluvy s provozem, což mate manažerské termíny. |
| `storage_path` | Cesta dostupná pro app kontejner, defaultně `/app/uploads`. | Uploady, importní soubory, exporty a budoucí přílohy. | Cesta existuje na hostu, ale není namountovaná do kontejneru. |
| `https_mode` | Zapnout, pokud je instance dostupná přes HTTPS nebo reverse proxy. | Secure cookies, externí odkazy, SSO a browser security. | Vypnuto v produkci za TLS proxy. |

> **Environment indikátory:** obrazovka také ukazuje, zda je k dispozici databázové nastavení, JWT secret a verze aplikace. Tyto indikátory se nepřepisují ve formuláři; říkají, zda je runtime připravený.

### Secrets / bezpečnostní předpoklady

Secrets obrazovka neslouží k zadávání hesel. Je to bezpečnostní kontrola, že citlivé hodnoty jsou nastavené mimo zdrojový kód a že se nebudou vypisovat do logů. Správně nastavené secrets jsou nutné pro autentizaci, audit a ochranu databáze.

| Kontrola | Co znamená | Co dělat při chybě | Dopad |
| --- | --- | --- | --- |
| JWT secret present | Server má tajný klíč pro podepisování tokenů. | Doplnit `JWT_SECRET` nebo odpovídající secret v orchestraci. | Bez něj nelze bezpečně přihlašovat uživatele. |
| DB credentials present | Runtime zná přístup k PostgreSQL. | Opravit DB env/secrets a restartovat kontejnery. | Bez DB credentials nelze číst ani zapisovat konfiguraci. |
| Outside source code | Secrets nejsou uložené v commitu nebo statickém konfiguračním souboru v repository. | Přesunout je do `.env`, vaultu nebo orchestrátoru. | Snižuje riziko úniku přístupů do Gitu. |
| No plaintext in logs | Aplikace nemá vypisovat hesla a tokeny do logů. | Zkontrolovat log level a proxy middleware. | Chrání provozní logy, support bundle a auditní exporty. |

### Admin / první administrátorský účet

První administrátor je kořenová odpovědnost celé instance. Tento účet vytvoří další uživatele, role, skupiny, SSO nastavení a referenční data. Proto je heslo přísnější a e-mail je důležitý i pro pozdější fronty, review a osobní fronty.

| Pole / volba | Význam | Validace | Dopad |
| --- | --- | --- | --- |
| `username` | Login prvního lokálního admina. | Povinné. | Použije se na přihlášení a ve správě uživatelů. |
| `displayName` | Čitelné jméno osoby nebo servisního správce. | Povinné. | Zobrazuje se v auditu, rozhodnutích, review a hlavičkách. |
| `email` | Kontaktní e-mail admina. | Povinný a musí obsahovat `@`. | Vazba na osobní fronty, role assignments, governance review a personalizaci home. |
| `password` | Lokální heslo. | Min. 10 znaků, velké i malé písmeno, číslo a speciální znak. | Server ukládá hash, ne plaintext. |
| `confirmPassword` | Potvrzení hesla. | Musí přesně souhlasit. | Brání překlepu při prvním účtu. |
| `mustChangePassword` | Vynutí změnu po prvním přihlášení. | Volitelné, defaultně zapnuté. | Vhodné při předání účtu jinému správci nebo při instalaci dodavatelem. |

> **Pozor:** pokud už admin existuje, obrazovka má uživatele upozornit. V produkci se první účet nemá znovu vytvářet bez řízeného repair postupu.

### Connectivity / databázová připravenost

Connectivity krok ověřuje, že aplikace nejen dosáhne na PostgreSQL, ale že má i právo zapisovat a že existuje nebo lze připravit platform schema. Bez tohoto kroku by se chyba projevila až u migrací nebo při prvním importu.

| Kontrola | Co znamená | Pokračování povoleno? | Co opravit při chybě |
| --- | --- | --- | --- |
| `db_reachable` | Aplikace se připojí k DB hostu a databázi. | Ano jen při OK. | Host, port, síť, DNS, firewall, container network. |
| `db_write_access` | Uživatel DB může zapisovat potřebné objekty. | Ano jen při OK. | DB role, granty, vlastnictví schémat, connection string. |
| `platform_schema` | Platform schema existuje nebo je připravitelné pro instalaci. | Ano jen při OK. | Migrace, schema ownership, konfliktní stará instalace. |
| Run check | Spustí aktuální ověření. | Po úspěchu odemkne další krok. | Používat po každé změně DB konfigurace nebo restartu. |

### Modules / výběr domén aplikace

Moduly určují, jaké části S3C Manageru budou aktivní. Core katalog je povinný, protože bez něj neexistují služby, portfolio ani governance základ. C3 modul je volitelný, ale pro FMN/NATO logiku, capability mapu a C3 entity workspace je zásadní.

| Volba | Stav | Co zapne | Kdy použít |
| --- | --- | --- | --- |
| Service Catalogue Core | Povinné, zaškrtnuté a disabled. | Služby, katalog, portfolio, readiness, governance queue a základní admin reference. | Vždy. |
| `activateC3` / C3 Taxonomy | Volitelné. | C3 menu, capability mapu, C3 služby, aplikace, data objects, TINs, FMN spirals a C3 API. | Zapnout, pokud organizace řídí služby přes C3/FMNs nebo chce capability coverage. |

> **FMN souvislost:** C3 modul dává smysl tam, kde služba není jen IT služba, ale podporuje schopnost, interoperabilitu, C3 prvek, datový tok nebo TIN v rámci federovaného prostředí.

### Data plan / co se naplní do databáze

Data plan odděluje referenční data od ukázkových a business dat. To je důležité: referenční číselníky a základní katalogové tabulky jsou potřeba pro správné fungování aplikace, zatímco demo data jsou pomůcka pro školení a nemají se míchat do produkční evidence bez vědomého rozhodnutí.

| Balíček | Povinnost | Obsah | Dopad |
| --- | --- | --- | --- |
| Core installation | Povinné. | Základní schémata, metadata a instalační stav. | Bez něj nelze instanci považovat za READY. |
| Reference seed service catalogue | Povinné. | Číselníky a výchozí hodnoty pro služby, readiness a governance. | Ovlivňuje selecty, validace a vysvětlující texty v UI. |
| Reference seed C3 | Povinné jen při aktivaci C3. | C3 reference, spirals, typy entit a mapovací hodnoty. | Bez něj C3 workspace nemá konzistentní terminologii. |
| Business data service catalogue | Volitelné. | První reálná data vložená importem nebo připraveným balíkem. | Vznikají služby, vazby, owners nebo portfolio evidence. |
| `seedDemoData` | Volitelné. | Ukázkové služby, capabilities, review a provozní data. | Výborné pro školení, nevhodné pro čistou produkci bez dohody. |

### Upload / první importní soubory

Upload umožní vložit první sadu služeb nebo katalogových dat hned během instalace. Obrazovka je vhodná pro čistý start, kdy už existuje připravený export z Excelu, CMDB, EA nástroje nebo předchozí verze katalogu. Import lze přeskočit a provést později přes Import workspace.

| Ovládací prvek | Možnosti | Co znamená | Vazba |
| --- | --- | --- | --- |
| Upload zone | `.csv`, `.xlsx`, `.json`, více souborů. | Vybere soubory pro preview a případný import. | Soubor se zatím necommitne do DB, nejdříve jde do preview. |
| Uploaded files list | Název, velikost a typ podle přípony. | Kontrola, zda uživatel nahrál správné balíčky. | Seznam se použije v kroku Preview a Execute. |
| Remove file | Odebrání jednoho souboru. | Odstraní soubor z aktuálního instalačního běhu. | Neovlivňuje DB, pokud ještě nebyl proveden Execute. |
| Skip import | Pokračovat bez souborů. | Instalace poběží jen s reference/demo nastavením. | Reálná data lze doplnit později v `/import`. |

### Preview / kontrola importu před zápisem

Preview krok je záměrně před Execute. Uživatel má vidět, kolik souborů a řádků bude importováno, které sloupce aplikace poznala, co chybí a zda jsou chyby fatální. Je to obdoba dry-run principu: rozhodnutí o zápisu má přijít až po srozumitelné kontrole.

| Prvek | Význam | Kdy je problém | Doporučená reakce |
| --- | --- | --- | --- |
| Files total | Počet souborů ve frontě importu. | Je vyšší nebo nižší, než uživatel čekal. | Vrátit se na Upload a upravit seznam. |
| Rows to import | Počet datových řádků rozpoznaných v souborech. | Je 0 nebo výrazně nesedí s originálním exportem. | Zkontrolovat oddělovač, hlavičku, formát nebo encoding. |
| Ready | Počet souborů bez fatální chyby. | Ready je 0. | Neprovádět Execute, opravit soubory. |
| Errors | Počet fatálních chyb. | CSV nemá datový řádek nebo se soubor nepodařilo načíst. | Opravit zdrojový soubor, ne jen přejmenovat příponu. |
| Required present/missing | Rozpoznání povinných nebo očekávaných sloupců. | Chybí identifikátor služby, název nebo zásadní mapping. | Upravit exportní šablonu podle kapitoly 07 Import. |
| Warnings | Ne fatální upozornění, např. chybějící doporučené sloupce nebo service_type. | Import projde, ale data budou hůř použitelná. | Doplnit sloupce, pokud mají být služby governance-ready. |

### Execute / finální provedení instalace

Execute je první skutečně finální krok. Spouští instalaci, aktivaci modulů, seed demo dat podle volby a případný import souborů. Obrazovka má proto checklist, progress bar a log, aby administrátor viděl, co se stalo a kde přesně by došlo k selhání.

| Prvek | Co dělá | API / vazba | Co kontrolovat |
| --- | --- | --- | --- |
| Core activation | Zapne povinné katalogové jádro. | `/api/v1/install/execute` | Musí být aktivováno vždy. |
| C3 activation | Zapne nebo přeskočí C3 Taxonomy podle volby z Modules. | Module registry a C3 reference seed. | Pokud organizace používá FMN/C3, nemá být přeskočeno omylem. |
| Admin account ready | Kontroluje, že bootstrap admin existuje nebo byl zadán. | `platform.users` a auth API. | Bez admina není po instalaci kdo instanci spravovat. |
| Release metadata | Zapisuje verzi a instalační metadata. | Installation summary a schema metadata. | Důležité pro audit a budoucí upgrade. |
| Import login | Pro import se aplikace přihlásí vytvořeným adminem a získá token. | `/api/v1/auth/login` | Pokud selže, instalace může být READY, ale import bude přeskočen nebo neúplný. |
| Import files | Platné soubory se posílají do importního endpointu. | `/api/v1/import/services/csv` se source_name. | Výsledek ověřit v summary a později v Import workspace. |

> **Provozní pravidlo:** Execute nedělejte bez připravené zálohy, pokud instalujete nad existující DB nebo po předchozím neúspěšném pokusu.

### Summary / výsledek a přechod do provozu

Poslední obrazovka je instalační předávací protokol. Ukazuje, zda instance přešla do READY, jaká verze aplikace a schématu běží, jaké moduly jsou aktivní a jak dopadl import. Z hlediska ITIL je to bod, kdy lze instanci předat do běžného provozu a začít spravovat katalog.

| Pole / výsledek | Význam | Co dělat dál | Vazba |
| --- | --- | --- | --- |
| Status | Výsledek instalace, typicky READY nebo failed. | Při READY pokračovat na login, při failed řešit log a repair. | `system_installation` / install summary. |
| App version | Nasazená verze aplikace. | Zapsat do release evidence a provozní dokumentace. | Pomáhá při supportu a upgrade. |
| Schema version | Verze databázových migrací. | Ověřit proti očekávané release verzi. | `schema_migrations`. |
| Active modules | Seznam zapnutých modulů. | Ověřit, zda odpovídá rozhodnutí z kroku Modules. | Řídí menu a dostupné funkce. |
| Imported files | Počet souborů zpracovaných během instalace. | Pokud nesedí, zkontrolovat importní log. | Import audit a source_name. |
| Inserted / Updated | Počet vložených a aktualizovaných záznamů. | Po přihlášení ověřit v katalogu a importním reportu. | Služby a související katalogová data. |
| Row errors | Počet řádkových chyb. | Opravit soubor a opakovat import v `/import`. | Neúplná data mohou ovlivnit readiness a vazby. |
| Go to sign-in | Přechod na přihlášení. | Přihlásit se prvním adminem a dokončit administraci. | `/login`. |

## Administrátorské instalační okno po nasazení

| Akce | Co dělá | Riziko | API / DB |
| --- | --- | --- | --- |
| Summary | Čte instalační stav, moduly, verzi a DB health. | Bez zápisu. | `GET /api/v1/install/summary`, `system_installation`, `module_registry`. |
| Seed demo | Doplní ukázková data. | Zapisuje do katalogu a C3. V produkci jen vědomě. | `POST /api/v1/install/seed-demo`. |
| Repair | Opraví instalaci nebo migrace. | Mění migrační a instalační stav, dělat po backupu. | `POST /api/v1/install/repair`, `schema_migrations`. |
| Open import | Kontrola importů po seedu nebo migraci. | Podle další akce může být read-only nebo zápis. | `/import`, `/administration/import`. |

## Vazby instalace

- **`/install`** — Prvotní wizard. Před READY řeší bootstrap, po READY má být chráněn stavem a právy.
- **`/administration/installation`** — Alias na administrátorské instalační okno.
- **`/administration/installation`** — Stav, summary, seed a repair po instalaci.
- **`/login`** — Navazuje po vytvoření prvního admina.
