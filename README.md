# 🥊 FREAK RELATIONS

Rozbudowana, interaktywna **mapa relacji zawodników** polskich freak fightów. Bez zbędnych dodatków — czysty graf: kto z kim ma wojnę, kto się pojednał, które konflikty rozstrzygnęły walki (i z jakim wynikiem) oraz czego można się spodziewać dalej.

**Online:** https://mivus.github.io/polska-mapa-freak-fightow/

## Funkcje mapy

- **Graf siłowy** (SVG, vanilla JS): przeciąganie węzłów, zoom kółkiem, przesuwanie tła, dwuklik = reset widoku.
- **Krawędzie zależne od typu relacji:**
  - 🔥 **konflikt aktywny** — czerwona ciągła,
  - ✅ **konflikt rozwiązany** (walką lub zgodą) — czerwona przerywana,
  - ⚔ **walka** — złota, **strzałka wskazuje pokonanego**, przy zwycięzcy etykieta 🏆, na środku skrót metody (KO/TKO/SUB/PT/DQ),
  - 🤝 **zgoda / pojednanie** — zielona przerywana,
  - ⏳ **zapowiedziana walka** — niebieska przerywana.
- **Hover** na zawodniku podświetla jego powiązania i przyciemnia resztę grafu; tooltipy na węzłach i krawędziach.
- **Panel profilu** po kliknięciu: bilans, aktywne wojny, wszystkie relacje z wynikami walk i perspektywy na przyszłość.
- **TOPKI** (gdy nic nie zaznaczono): największe aktywne wojny, najwięcej zwycięstw, nadchodzące walki.
- **Filtry** relacji, wyszukiwarka z podpowiedziami i przycisk „💥 losowa wojna”.
- **Radar sceny** — prognozy i zakontraktowane walki (np. finał beefu Labryga–Załęcki na FAME 34, 12.12.2026).

## Struktura

- `data.js` — wszystkie dane: `FIGHTERS`, `BEEFS` (status: aktywny / rozwiązany walką / zakończony zgodą), `FIGHTS` (ze zwycięzcą i metodą), `TRUCES`, `UPCOMING`, `FORECASTS`
- `app.js` — symulacja siłowa, render SVG, interakcje, panel, TOPKI
- `index.html`, `style.css` — interfejs

Nowe relacje dodajesz w `data.js` — graf, bilanse, TOPKI i radar aktualizują się same.

## Źródła i zastrzeżenia

Dane z publicznych źródeł (m.in. pl.wikipedia.org, zawodtyper.pl, kanalsportowy.pl, fightsport.pl, sport.interia.pl, efortuna.pl, mma.pl), stan: grudzień 2026. Bilanse liczone wyłącznie z walk ujętych w bazie — mogą być niepełne. Projekt rozrywkowo-edukacyjny.
