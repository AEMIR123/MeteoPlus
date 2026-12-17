# MeteoPlus

Aplikacja mobilna w React Native (Expo, TypeScript) do zapisywania objawów meteopatycznych razem z aktualnymi danymi pogodowymi i odczytem akcelerometru.

## Funkcje

- Pobieranie lokalizacji GPS (z fallbackiem na Warszawę) oraz aktualnej pogody z Open-Meteo (temperatura, wilgotność, ciśnienie).
- Odczyt akcelerometru (`expo-sensors`) i obliczanie wskaźnika drżenia (z opcją pauzy oraz symulacji).
- Lokalny zapis, edycja i usuwanie wpisów w SQLite (`expo-sqlite`).
- Obliczanie indeksu ryzyka meteopatycznego i prostych statystyk z ostatnich wpisów.

## Uruchomienie

```bash
npm install
npm start
```

### Android Studio

1. Otwórz folder `android` w Android Studio.
2. Wybierz konfigurację `app` oraz emulator lub podłączony telefon.
3. Kliknij **Run**.

### Expo Go

Uruchom `npm start` i wciśnij `a` (Android) lub zeskanuj kod QR w Expo Go (SDK 52).

## Testy

```bash
npm test
```

## Struktura

- `App.tsx` - główny widok aplikacji
- `src/components/LogItem.tsx` - pojedynczy wpis na liście
- `src/database/db.ts` - obsługa SQLite (CRUD)
- `src/services/weatherApi.ts` - pobieranie pogody z Open-Meteo
- `src/utils/meteoCalculator.ts` - obliczenia ryzyka, ciśnienia, drżenia i walidacja
- `src/utils/__tests__/meteoCalculator.test.ts` - testy jednostkowe (Jest)
