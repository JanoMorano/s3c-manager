# Profil, role a AI asistenti

Profil otevřete kliknutím na své jméno vlevo dole, na telefonu přes **Více**. Přímá adresa je `/user-info`.

![Profil uživatele](../../../frontend/public/img/help/cs/profile.webp)

## Údaje v profilu

| Údaj | K čemu slouží |
| --- | --- |
| Jméno, příjmení, zobrazované jméno | Zobrazují se v revizích, rozhodnutích a v záznamech změn. Používejte jméno osoby, ne „admin“. |
| E-mail | Podle něj aplikace pozná vaše služby a revize. Musí se shodovat s e-mailem v roli u služby. |
| Jazyk | Čeština nebo angličtina. Podle jazyka se otevírá i nápověda. |
| Oddělení, telefon | Kontaktní údaje. |
| Barva avataru | Jen vzhled. |

Světlý a tmavý vzhled přepnete ikonou slunce nebo měsíce vpravo nahoře.

## Změna hesla

Heslo si v profilu změní jen uživatel s místním účtem. Změna ukončí všechna vaše ostatní přihlášení. Kdo se přihlašuje firemním účtem (SSO), mění heslo ve firemním systému.

## Role a oprávnění

| Role | Co smí |
| --- | --- |
| viewer | Číst katalog, vazby, připravenost, revize a rozhodnutí. |
| editor | Navíc zakládat a upravovat služby, vazby, revize a rozhodnutí, importovat a vidět Schopnosti a C3. |
| admin | Všechno včetně uživatelů, skupin, číselníků a schvalování výjimek. |

Skupina může přístup dál zúžit. Pak některé údaje nevidíte, nebo je nemůžete upravit:

- Místo skryté hodnoty je pomlčka. Neznamená to, že údaj chybí.
- Podle skrytého údaje nejde filtrovat ani řadit.
- Když měníte údaj, na který nemáte právo, uložení skončí chybou se jménem pole.

Kdo za službu odpovídá, určuje role u služby (například vlastník). Ta vám ale sama nedává právo službu upravovat.

## AI asistent (MCP)

Aplikaci můžete připojit k AI asistentovi, který umí protokol MCP. Asistent pak za vás hledá v katalogu, vysvětlí, co službu blokuje, nebo připraví změnu. Funkci zapíná administrátor. Když je vypnutá, část „Přístup pro AI asistenty“ v profilu není.

![Tokeny pro AI asistenty](../../../frontend/public/img/help/cs/mcp.webp)

1. V profilu zadejte název tokenu a platnost.
2. **Povolit změny** zaškrtněte jen tehdy, když má asistent i zapisovat. Tuto volbu vidí editor a administrátor.
3. Zkopírujte token. Podruhé se nezobrazí.
4. V asistentovi nastavte adresu serveru z profilu a hlavičku `Authorization: Bearer <token>`.

Pro Claude Code:

```
claude mcp add --transport http s3c https://adresa-aplikace/api/v1/mcp --header "Authorization: Bearer s3c_mcp_..."
```

| Asistent umí | Asistent neumí |
| --- | --- |
| hledat, číst služby, dopady, připravenost, revize, rozhodnutí, portfolia a pokrytí schopností | mazat, importovat, měnit uživatele a nastavení |
| s povolenými změnami: založit koncept, upravit a publikovat službu, nastavit vlastníka, přidat vazbu, založit revizi, zapsat rozhodnutí | schválit výjimku z připravenosti |

> Asistent vidí a smí přesně to, co vy. Co přečte, odchází k provozovateli jeho modelu. Používejte jen asistenta, který smí vaše data zpracovávat, a před každou změnou si ji nechte ukázat.

Token zrušíte v profilu tlačítkem **Zrušit**. Přestane platit i po vypršení, po zablokování účtu a po obnovení hesla administrátorem.

## Moje služby

Dole v profilu je seznam služeb, u kterých jste vlastník.

## Řešení potíží

| Potíž | Co zkontrolovat |
| --- | --- |
| Nevidím svoji revizi | E-mail v profilu se musí shodovat s osobou, které je revize přidělená. |
| Chybí mi část menu | Část vyžaduje vyšší roli, nebo je modul vypnutý. |
| Nemůžu změnit heslo | Účet je z firemního přihlášení. |
| Aplikace mě odhlásila | Heslo změnil administrátor, nebo jste ho změnili na jiném zařízení. |
