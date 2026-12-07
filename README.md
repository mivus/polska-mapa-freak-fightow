# 🥊 Mapa relacji — polskie freak fighty

Interaktywna **mapa relacji** polskiej sceny freak fightów: kto z kim ma wojnę, kto się pojednał, które konflikty rozstrzygnęły walki — **z jakim wynikiem** — i czego można się spodziewać dalej.

## Zobacz online

```
https://mivus.github.io/polska-mapa-freak-fightow/
```

## Co znajdziesz na mapie

- **🕸️ Sieć relacji** — graf siłowy (przeciąganie węzłów, zoom, pan):
  - 🔥 **aktywne konflikty** (czerwone, ciągłe),
  - ✅ **konflikty rozwiązane** (czerwone, przerywane — walką lub zgodą),
  - ⚔ **walki** (złote) ze **strzałką wskazującą pokonanego**, etykietą zwycięzcy 🏆 i skrótem metody (KO/TKO/SUB/PT/DQ),
  - 🤝 **zgody / pojednania** (zielone, przerywane),
  - ⏳ **zapowiedziane walki** (niebieskie).
  - Kliknięcie zawodnika otwiera profil: bilans, wszystkie relacje z wynikami i perspektywami na przyszłość.
- **👥 Zawodnicy** — karty z bilansami i opisami.
- **📜 Oś czasu** — cała historia sceny od pierwszego freak fightu (Pudzian vs Najman, 2009) po Prime 19 (2026), z wynikami walk.
- **🔮 Co dalej** — prognozy: trylogia Najman–Muran, finał beefu Labryga–Załęcki (FAME 34, 12.12.2026), wojna Kasjo–Tańcula o Prime, przyszłość Kwiecińskiego, relacje FAME–Prime.

## Struktura

- `index.html` — interfejs (zakładki, toolbar, panel)
- `data.js` — **wszystkie dane**: zawodnicy, beefy, walki z wynikami, zgody, zapowiedzi, prognozy, oś czasu
- `app.js` — graf siłowy SVG (pan/zoom/drag), panele, filtry, wyszukiwarka
- `style.css` — wygląd

## Rozszerzanie

Dopisz wpisy w `data.js` (`FIGHTERS`, `BEEFS`, `FIGHTS`, `TRUCES`, `UPCOMING`, `FORECASTS`, `TIMELINE_EXTRA`) — mapa, bilanse i oś czasu aktualizują się automatycznie.

## Źródła i zastrzeżenia

Dane zestawione z publicznych źródeł (pl.wikipedia.org, zawodtyper.pl, kanalsportowy.pl, fightsport.pl, sport.interia.pl, sport1.pl, supersport.se.pl, mma.pl, efortuna.pl, meczyki.pl), stan: grudzień 2026. Bilanse liczone tylko z walk ujętych w bazie. Projekt rozrywkowo-edukacyjny.
