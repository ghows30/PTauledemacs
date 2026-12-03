# DEMACS Aule — PWA Orari Aule e Laboratori UniCal

Progressive Web App semplice, veloce e leggibile per consultare quotidianamente gli orari di **aule e laboratori del Dipartimento DEMACS** (Università della Calabria), pensata per gli studenti Part-Time.

Legge in tempo reale i dati dai due calendari pubblici ufficiali Cineca UP:
- **Aule DEMACS** (`16 aule`): `https://unical.prod.up.cineca.it/calendarioPubblico/linkCalendarioId=62837b516c2174043220ec36`
- **Laboratori DEMACS** (`4 laboratori`): `https://unical.prod.up.cineca.it/calendarioPubblico/linkCalendarioId=62875c5cb9bd1c06d17008d5`

## Funzionalità principali

- **Per Aula (vista predefinita)**: tutte le aule e laboratori attivi raggruppati per **Cubo** (`Cubo 16C`, `Cubo 30A`, `Cubo 30B`, `Cubo 31A`, `Cubo 31B`), con fascia complessiva (`es. 09:30–18:30`) e elenco immediato di orari, materie e docenti senza dover aprire decine di popup.
- **Per Orario**: elenco cronologico raggruppato per ora di inizio, con evidenza delle lezioni in corso e indicazione di inizio/fine giornata per ogni aula.
- **Griglia 08:00–20:00**: panoramica visiva orizzontale con linea dell'ora corrente.
- **Aule locali e aule fisse**: ogni studente può salvare in locale sul proprio dispositivo aperture extra per un giorno specifico, aperture fisse ricorrenti (Lun–Sab) e contrassegnare con la stellina (`★ Fisse`) le proprie aule abituali per filtrare tutto in un tocco.
- **PWA Offline-First**: installabile su smartphone e desktop, cache locale degli orari per la consultazione anche senza segnale dentro i Cubi, tema Chiaro/Scuro con toggle diretto.

## Avvio locale e build

```bash
npm install
npm run dev      # sviluppo locale
npm run build    # build di produzione in dist/
npm run preview  # anteprima build di produzione
```
