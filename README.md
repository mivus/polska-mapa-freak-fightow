# 🥊 Polska mapa freak fightów

Interaktywna mapa Polski pokazująca świat polskich freak fightów:

- **konflikty / beefy** (czerwone) — między zawodnikami i federacjami,
- **zgody / pojednania** (zielone),
- **walki** (żółte) — stoczone w oktagonie,
- **gale i areny** na mapie Polski (FAME MMA, Prime Show MMA, Clout MMA, High League, MMA-VIP, Wotore).

## Uruchomienie

Otwórz `index.html` w przeglądarce lub opublikuj przez GitHub Pages:

```
https://mivus.github.io/polska-mapa-freak-fightow/
```

## Struktura

- `index.html` — strona główna (zakładki: mapa, sieć relacji, wydarzenia, legenda)
- `data.js` — dane: federacje, zawodnicy, relacje (konflikt/zgoda/walka), wydarzenia z lokalizacjami
- `app.js` — logika: mapa (Leaflet + OpenStreetMap), graf relacji SVG, listy i filtry
- `style.css` — styhle

## Rozszerzanie danych

Dodaj wpisy do tablic `ORGS`, `FIGHTERS`, `RELATIONS` i `EVENTS` w `data.js` — mapa i graf aktualizują się automatycznie.

## Źródła

Dane zestawione na podstawie publicznych źródeł (pl.wikipedia.org, plotkopedia.com, socialradar.pl, mma.pl, interia.pl, wirtualnemedia.pl, 4influ.pl, glamrap.pl). Projekt rozrywkowy — dane mogą być niepełne.
