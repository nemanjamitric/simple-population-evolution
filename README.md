# Naloga 3 - Evolucija

Simulacija prikazuje eno populacijo bitij, ki imajo lastnosti:
- `energija`
- `hitrost`
- `velikost`
- `zaznava`

V vsaki generaciji:
- bitja zacnejo na robu polja, ki predstavlja varno obmocje,
- po polju se pojavi izbrano stevilo kosov hrane,
- bitja nakljucno raziskujejo okolje, iscejo hrano, bezijo pred vecjimi ali lovijo manjsa bitja,
- gibanje porablja energijo glede na lastnosti bitja,
- bitje prezivi le, ce po zauziti hrani pride nazaj na rob,
- bitje, ki zbere vsaj dva vira hrane in se vrne na rob, ustvari potomca,
- potomec ima majhno moznost mutacije lastnosti.

Graf prikazuje:
- velikost populacije skozi generacije,
- povprecno energijo,
- povprecno hitrost,
- povprecno velikost,
- povprecno zaznavo.

Na voljo sta dva scenarija:
- `Konstantna hrana`
- `Vsako generacijo manj hrane`

## Zagon

```bash
npm install
npm run dev
```

Za produkcijski build:

```bash
npm run build
npm run preview
```
