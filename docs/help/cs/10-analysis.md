# Grafy, dopady a mezery

Analýzy odpovídají na tři otázky: co ovlivní změna služby, kde chybí pokrytí schopností a proč služba není připravená.

## Kam jít

| Otázka | Stránka |
| --- | --- |
| Jak spolu služby souvisí? | Služby → Graf vazeb (`/services/graph`) |
| Co ovlivní změna jedné služby? | Detail služby → Vazby, nebo `/services/{id}/graph` |
| Která schopnost nemá službu? | Schopnosti a C3 → Schopnosti, pohled mezery (`/capabilities?view=gaps`) |
| Kde se služby překrývají? | `/capabilities?view=overlaps` |
| Proč službu nejde publikovat? | Řízení → Připravenost (`/operations/readiness`) |

## Graf vazeb

![Graf vazeb](../../../frontend/public/img/help/cs/graph.webp)

| Ovládání | Co dělá |
| --- | --- |
| Pouze graf / Vazby textově / Detail | Skryje okolí grafu, zobrazí vazby jako text, otevře panel s podrobnostmi. |
| Hledat služby, Portfolio, Stav | Omezí zobrazené služby. |
| Rozložení | Podle závislostí, nebo podle portfolia. |
| Hloubka zvýraznění | Kolik kroků od vybrané služby se zvýrazní. |
| Typ spojnic a styl čar | Jen vzhled. |

Kliknutím službu vyberete, dvojklikem otevřete její detail. Uzly můžete přetáhnout. Editorovi se poloha uloží pro všechny, **Obnovit rozložení** ji vrátí.

Jak číst čáry: silná čára je povinná vazba, průhledná je neověřená. Význam barev je v legendě.

## Graf jedné služby

Na `/services/{id}/graph` je služba s přímým okolím včetně schopností C3, pokud je modul zapnutý. Vlevo jsou počty uzlů a vazeb a **Export do PDF**. Kliknutím na uzel nebo čáru zobrazíte podrobnosti.

## Dopad změny

Před změnou nebo vyřazením služby:

1. Otevřete detail služby a záložku **Vazby**. Zajímá vás hlavně to, co závisí na ní.
2. Zkontrolujte, které vazby jsou povinné a které neověřené. Neověřenou vazbu nejdřív potvrďte s vlastníkem.
3. V grafu se podívejte i na druhý a třetí krok.
4. U každé dotčené služby zjistěte vlastníka a stav.
5. Výsledek zapište jako rozhodnutí v Řízení → Rozhodnutí.

Službu, na které závisí jiné služby, aplikace nedovolí smazat. Úplný seznam dopadů vrací i API `GET /api/v1/services/{id}/impact` a AI asistent.

## Co je se službou špatně

| Signál | Typická příčina | Oprava |
| --- | --- | --- |
| Blokovaná | Chybí vlastník, SLA, nabídka nebo schopnost C3. | Odkaz u nesplněného pravidla v detailu služby. |
| Revize po termínu | Posuzovatel nereagoval, nebo není přidělený. | Rozhodnout, odložit s důvodem, nebo přidělit jinému. |
| Dobíhající služba má závislé služby | Ostatní ji stále používají. | Naplánovat náhradu a zapsat rozhodnutí. |
| Graf je prázdný | Služba nemá zapsané vazby. | Doplnit je v editoru v části Vazby a C3 mapování. |
| Hodně neověřených vazeb | Pocházejí z importu. | Potvrdit, nebo smazat ty, které neplatí. |

## Proč schopnosti chybí služba

| Stav | Oprava |
| --- | --- |
| Není namapovaná žádná služba | Doplnit mapování u existující služby, nebo službu založit. |
| Služba existuje, ale je blokovaná | Odstranit blokace služby. |
| Existuje jen podpůrné mapování | Označit hlavní službu jako primární. |
| Mapování je v jiné spirále | Zkontrolovat spirálu v mapě schopností a v importu. |

## Časté chyby

| Chyba | Správně |
| --- | --- |
| Blízký uzel se bere jako nejdůležitější. | Rozhoduje typ vazby, její povinnost a stav služby. |
| Graf se bere jako úplný. | Ukazuje jen zapsané vazby. Ověřte je s vlastníkem. |
| Mezera se zavře formálním mapováním. | Mapujte jen službu, která schopnost opravdu zajišťuje. |
