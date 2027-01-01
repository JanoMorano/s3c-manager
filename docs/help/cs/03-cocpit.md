# Přehled a moje úkoly

Přehled je první stránka po přihlášení. Ukazuje, co čeká na zásah, a každá položka vede přímo na místo, kde se to vyřeší.

![Přehled](../../../frontend/public/img/help/cs/overview.webp)

## Čísla nahoře

| Číslo | Co znamená | Kam vede |
| --- | --- | --- |
| služeb celkem | všechny služby v katalogu včetně konceptů a vyřazených | seznam služeb |
| připraveno | služby, kterým nic nebrání v publikaci | Řízení → Připravenost |
| blokováno | služby, které nesplňují aspoň jedno povinné pravidlo | Řízení → Připravenost |
| revize po termínu | zadané revize a termíny revize služeb, které už uplynuly | Řízení → Revize |

Jedna služba může být v čísle „revize po termínu“ dvakrát: jednou kvůli zadané revizi a podruhé kvůli vlastnímu termínu revize.

## Pracovní fronta

| Druh | Co to je | Co udělat |
| --- | --- | --- |
| Blokace | Službě chybí povinný údaj, například vlastník nebo SLA. | Odkaz vpravo otevře v editoru správnou část. Bez práva na úpravy otevře službu. |
| Po termínu | Zadaná revize nebo revize služby měla být hotová. | Dokončit revizi, nebo založit novou. |
| Kvalita dat | Vazby mezi službami, které nikdo nepotvrdil. Typicky pocházejí z importu. | Zkontrolovat vazby v grafu. |

Přepínač **Jen moje** nechá ve frontě jen služby, u kterých máte roli vlastníka, správce (steward) nebo manažera dodávky, a revize přidělené vám. Fronta se sama obnovuje po minutě.

> Služba je „vaše“, když se e-mail nebo jméno v její roli shoduje s e-mailem, uživatelským nebo zobrazovaným jménem ve vašem profilu. Když je „Jen moje“ prázdné, i když být nemá, zkontrolujte nejdřív e-mail v profilu.

## Moje úkoly

Stránka `/cockpit/my-tasks` ukazuje jen vaši práci:

- **Moje revize** přidělené vám, s termínem.
- **Blokátory** u vašich služeb.
- **Moje služby** a jejich příští revize.
- **Poslední rozhodnutí**, která se vás týkají.

## Co dělat podle role

| Role | Začněte tady | Pak |
| --- | --- | --- |
| Vlastník služby | Přehled → Jen moje | Odstranit blokace, doplnit chybějící údaje a požádat o revizi. |
| Posuzovatel | Moje úkoly nebo Řízení → Revize | Zkontrolovat připravenost, rozhodnout a napsat odůvodnění. |
| Manažer | čísla nahoře a Řízení → Souhrn | Zjistit, kdo má další krok a kde je vlastník přetížený. |
| Architekt | Schopnosti a C3 | Projít mezery a překryvy a opravit mapování. |
| Administrátor | Přehled → Všechny služby | Když stejný údaj chybí u mnoha služeb, hledat příčinu v číselnících nebo importu. |

## Časté otázky

| Otázka | Odpověď |
| --- | --- |
| Proč je vyřazená služba blokovaná? | Pravidla se vyhodnocují u všech služeb. Doplňte údaj, nebo požádejte administrátora o výjimku. |
| Proč číslo „blokováno“ nesouhlasí s filtrem Úplnost pod 50 %? | Blokace vychází z povinných pravidel, úplnost z počtu vyplněných údajů. Služba s úplností 60 % může být blokovaná. |
| Proč vidím jen celkový počet služeb? | Vaše skupina nemá přístup k připravenosti ani k revizím. Viz [08 Administrace](08-admin.md). |
| Proč se přehled nezobrazí? | Modul Řízení je vypnutý. Seznam služeb funguje i bez něj. |
