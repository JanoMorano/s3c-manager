# Instalace, prvotní wizard a provozní předpoklady

Instalace připravuje databázi, první administrátorský účet, moduly a volitelná seed/import data. Je to jediná část aplikace, která je dostupná ještě před běžným přihlášením, proto musí být chráněna instalačním stavem a setup tokenem.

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
| Reverse proxy | Není nutná pro lokální běh | Nginx, Traefik nebo firemní ingress s TLS | Ovlivňuje SSO callbacky, secure cookies a adresu klienta v záznamech. |
| Secrets | `JWT_SECRET`, DB heslo | Souborové secrets nebo vault | Chybná správa secretů ohrožuje přihlášení i databázi. |
| Práva k souborům | Zápis do upload/storage složky | Dedikovaný volume s backupem | Importy, exporty, instalační upload a budoucí evidence příloh potřebují konzistentní mount. |
| Zálohy | Ručně před produkční instalací | Automatický backup DB i upload volume | Repair, seed a import jsou zápisové operace. Bez zálohy nejde bezpečně vracet stav. |

## Průvodce instalací: 4 kroky

Po prvním spuštění se aplikace otevře na adrese `/install`.

### 1. Začátek

Vyberte jazyk, zadejte instalační token (hodnota `INSTALL_SETUP_TOKEN` z nastavení kontejneru) a zvolte **Ověřit prostředí**.

| Kontrola | Když neprojde |
| --- | --- |
| Databáze odpovídá, zápis, tabulky a verze databáze | Instalace nepokračuje. U kontroly je napsáno, co opravit. |
| Heslo k databázi | Upozornění: heslo je výchozí nebo vzorové. |
| Šifrované spojení (HTTPS) | Upozornění: stránka je otevřená přes HTTP. |
| Počet reverzních proxy | Upozornění: není nastavené `TRUSTED_PROXY_HOPS`. |

Upozornění instalaci nebrání, před ostrým provozem je ale vyřešte.

### 2. Správce

Vytvořte první účet. Heslo má alespoň 10 znaků, z toho velké a malé písmeno, číslici a speciální znak. Když už správce existuje (při opravě instalace), můžete ho ponechat.

### 3. Obsah

- **Schopnosti a taxonomie C3:** mapy schopností, pokrytí a mapa vazeb.
- **Ukázková data:** osm služeb s předponou `[DEMO]`.

Obojí jde zapnout i později v Administraci, na stránce Instalace.

### 4. Hotovo

Přihlaste se vytvořeným účtem. Proměnnou `INSTALL_SETUP_TOKEN` můžete odstranit. Data nahrajete v části [Import](07-import.md).

## Když se instalace přeruší

Po obnovení stránky nebo restartu kontejneru zadejte token znovu a zvolte **Pokračovat v rozdělané instalaci**.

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
