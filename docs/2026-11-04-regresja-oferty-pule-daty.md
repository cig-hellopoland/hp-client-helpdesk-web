# Kontrola regresji ofert i pul — 4.11.2026

Zgłoszenie: po ostatnim wdrożeniu sporadycznie znika dodawanie pul i nie można ustawić daty końca powtarzania. Na zrzutach widoczne są „Nowa oferta” bez zakładek oraz puste pole „W dniu” z błędem wcześniejszej daty.

## Potwierdzone przyczyny i poprawki (1.6.5)

1. Strony `pages/market/sight-events/create.jsx` i `edit.jsx` eksportowały ten sam komponent i przypisywały mu różne `getInitialProps`. Wspólna pamięć modułów oznaczała zależność od kolejności załadowania stron: kod tworzenia mógł nadpisać odczyt ID strony edycji. `itemId=null` uruchamiało widok nowej oferty, który nie pokazuje zakładki pul. Wydzielono osobne komponenty stron tak jak w naprawionych wcześniej stronach obiektów. Zachowano parametry partnera, obiektu i powrotu.
2. `DateTimePicker` kopiował godziny i minuty z pustej lub niepoprawnej poprzedniej daty. Nowo wybrana poprawna data stawała się przez to niepoprawna. Obecnie brak poprzedniej daty oznacza godzinę 00:00, a poprawna poprzednia data nadal zachowuje godzinę. Kontroler końca powtarzania ustawia dalej 23:59. Puste pole nie jest porównywane leksykograficznie z datą minimalną i nie zgłasza fałszywego błędu zakresu.
3. Wyłączenie i ponowne włączenie powtarzania mogło pozostawić tryb „W dniu” pomimo braku daty. Tryb jest teraz synchronizowany z danymi powtarzania. Wybór „Niestandardowe” zachowuje istniejącą datę końca zamiast nadpisywać ją `null`.

Historia lokalnego repozytorium pokazuje, że współdzielone strony pochodziły ze zmiany `0f9c8d9` (25.06.2026), a natywne pole daty z `1d7b777` (03.09.2026). Nie są to pliki dodane w operacjach masowych 1.6.4. Nie potwierdza to jednak dokładnej zawartości ostatniego wdrożenia na serwerze. Wcześniejsze 221 testów nie obejmowało tych scenariuszy.

## Sprawdzenie

- Przed poprawką nowe testy wykazały 4 niepowodzenia: dwie kolejności ładowania stron i dwie puste/niepoprawne wartości daty. Po poprawce ten zestaw ma 7 testów zaliczonych.
- Dodano również test wyłączenia/włączenia cykliczności i ponownego wyboru „W dniu”.
- Cały zestaw: **19 zestawów, 229 testów zaliczonych**. Polecenie: `node node_modules/jest/bin/jest.js --runInBand --cacheDirectory ../tmp/helpdesk-regression/jest`.
- Build wykonywany bezpośrednio przez `node node_modules/next/dist/bin/next build` z `NODE_OPTIONS=--openssl-legacy-provider` dla lokalnego Node 24.
- `git diff --check`: zaliczone.
- Przejrzano zapis flag: korzysta ze świeżego pełnego DTO i zachowuje niewybrane pola. Lokalny kod aktualizacji oferty w HT nie usuwa definicji pul podczas aktualizacji oferty. Testy operacji masowych nadal przechodzą. Nie stanowi to audytu faktycznych danych ani uruchomionej wersji na serwerze.

## Wdrożenie i odbiór

1. **hp-client-helpdesk-web 1.6.5** — poprawa przechodzenia między tworzeniem a edycją ofert, przywrócenie poprawnego rozpoznania zakładek oraz naprawa dat i przełączania powtarzania pul.

Zmiany przygotowane lokalnie. Nie wykonywano wdrożenia, masowych zapisów ani odczytu logów serwera. Nie są wymagane nowe zmiany backendu ani bazy.

Po wdrożeniu odśwież panel w przeglądarce, aby załadować nowe moduły. Sprawdź kolejno: otwarcie istniejącej oferty po wejściu w „Nowa oferta” (nagłówek edycji i zakładka pul), odwrotną kolejność oraz wybór daty końca w puli powtarzanej, w tym po wyłączeniu i ponownym włączeniu powtarzania. Odbiór w przeglądarce na serwerze pozostaje do potwierdzenia.
