# Operacje masowe na listach — 1.6.4

Przygotowano lokalnie 3.11.2026 w obecnym `hp-client-helpdesk-web`. Wdrożenie i odbiór na serwerze nie zostały wykonane.

## Obsługa

1. Otwórz listę partnerów, obiektów lub ofert i ustaw filtry. Operacja jest dostępna także na liście obiektów w karcie partnera.
2. Zaznacz pojedyncze wiersze albo pole w nagłówku tabeli, które obejmuje wszystkie wyniki aktualnego filtra. Licznik pokazuje zakres zaznaczenia. Zmiana filtra czyści zaznaczenie; sortowanie je zachowuje.
3. Kliknij „Zmień flagi zaznaczonych”. Dla każdej flagi wybierz „Bez zmian”, „Włącz” albo „Wyłącz”. Rozwiń „Wybrane pozycje”, aby sprawdzić nazwy i ID. Dopiero „Zastosuj do N pozycji” uruchamia zapis.
4. Sprawdź wynik: zapisane, już zgodne, błędy i niewykonane. Nieudane i niewykonane pozycje pozostają zaznaczone, jeżeli nadal pasują do odświeżonej listy. Kolejne podejście wymaga ponownego wyboru flag i zatwierdzenia.

| Lista | Flagi |
| --- | --- |
| Partnerzy | Blokada |
| Obiekty | Blokada, publikacja, sezonowo nieczynne |
| Oferty | Blokada, publikacja, sezonowo nieczynne, eksport do Google |

Włączanie i wyłączanie ustawia jawną wartość dla całego zaznaczenia, również gdy początkowe flagi są różne. Pozostawienie „Bez zmian” nie nadpisuje tej flagi. Zachowywane są indywidualne daty przerwy sezonowej: włączenie flagi nie musi oznaczać trwającej dziś przerwy, jeżeli dana pozycja ma przyszły lub zakończony zakres dat. Bez dat flaga obowiązuje do wyłączenia. Znaczenie flag nie ulega zmianie: przerwa sezonowa jest komunikatem, a eksport do Google wyznacza zakres osobnego procesu eksportu.

## Zapis i uprawnienia

- `components/BulkCatalogFlags` obsługuje zaznaczenie, formularz, blokadę wielokrotnego kliknięcia, postęp, zatrzymanie i raport. Wspólny nagłówek tabeli przyjmuje dodatkową komórkę zaznaczenia.
- `redux/bulkCatalogFlags` rejestruje osobną logikę w `services/redux/logic.js`. Korzysta z istniejącego klienta HTTP, tokenów i interceptorów. Nie wywołuje akcji pojedynczych rekordów z `latest: true`, które mogłyby wzajemnie anulować żądania.
- `utils/bulkCatalogFlags` przetwarza rekordy kolejno. Dla partnera używa `GET /partners/:id`, a potem `PATCH /partners/:id` z samą flagą `blocked`. Standardowy zapis flag obiektu lub oferty pobiera pełny rekord w języku domyślnym i wysyła aktualne dane z wybranymi flagami przez `PUT /:resource/:id/languageVersion/:language`. Zdjęcia, PDF, pule, kontakt, udogodnienia i pozostałe dane są zachowywane. Rekord już zgodny z celem nie jest zapisywany ponownie.
- Poprawka z 12.11.2026 dodaje `PATCH /helpdesk/sight-events/:id/google-export/disable` do masowego wyłączenia eksportu. Backend sprawdza dostęp do oferty i zapisuje tylko flagę w HP. Odpowiedź `changed` wskazuje, czy flaga została zmieniona, czy była już wyłączona. Włączenie eksportu korzysta ze standardowego zapisu oferty z walidacją publikacji.
- Jeśli w tej samej operacji wybrano wyłączenie eksportu i zmianę innych flag, Helpdesk najpierw wyłącza eksport, a potem zapisuje pozostałe flagi. Jeżeli drugi zapis zostanie odrzucony, raport wskazuje, że eksport jest już wyłączony. Wdrożenie poprawki wymaga najpierw backendu HP `2.0.20.27`, a potem frontendu Helpdesku.
- Partnerzy: ROOT, ADMIN, SALESMAN, HELPDESK_PARTNER_MANAGER. Obiekty/oferty: dodatkowo HELPDESK_CONTENT_MANAGER. SUPPORT nie widzi operacji masowych. Backend nadal kontroluje dostęp do każdego rekordu. Kolejka sprawdza zalogowanie, identyfikator operatora i role przed dalszym zapisem.
- Walidacja/404 pojedynczego rekordu pozwala przejść do następnego. Brak połączenia, brak sesji/uprawnień, 429 lub błąd serwera zatrzymuje resztę kolejki. Nie ma automatycznego ponowienia niepewnego zapisu. Raport wyróżnia brak potwierdzenia po błędzie połączenia podczas zapisu.
- Zatrzymanie lub opuszczenie widoku wstrzymuje kolejne zapisy; rozpoczętego zapisu nie cofa. Po zakończeniu lista jest odświeżana raz. Operacja nie jest transakcją zbiorczą i nie cofa wcześniejszych sukcesów. Istniejące API pełnego PUT nie zapewnia blokady równoczesnej edycji pomiędzy GET a PUT; świeży odczyt ogranicza nadpisywanie danych z niepełnej/starej listy.

## Weryfikacja lokalna

- Jest: **16 zestawów, 221 testów zaliczonych**, w tym 20 nowych testów kolejki i kontrolek. Zakres nowych testów: mieszane flagi, jawna wartość, świeży DTO i język domyślny, zachowanie mediów/pul/dat, odrzucanie niedozwolonych pól, częściowe sukcesy, błędy 401/403/429/500, niepotwierdzony zapis, opuszczenie widoku, zmiana filtra, role i podwójne kliknięcie.
- Polecenie: `node node_modules/jest/bin/jest.js --runInBand --cacheDirectory ../tmp/bulk-catalog-flags/jest`.
- Build Next.js: kompilacja serwera i klienta zaliczona. Lokalnie wykorzystano bezpośrednio `node node_modules/next/dist/bin/next build` z `NODE_OPTIONS=--openssl-legacy-provider` (Node 24); skrót `npm run build` nie znalazł lokalnego polecenia `next`.
- ESLint nowych plików produkcyjnych (`utils/bulkCatalogFlags.js`, `redux/bulkCatalogFlags.js`, `components/BulkCatalogFlags/index.jsx`) oraz `git diff --check`: zaliczone. Pełny lint zmienianych starszych widoków zgłasza problemy formatowania (m.in. CRLF i wcięcia); nie jest deklarowany jako zaliczony.
- Testy używają izolowanych odpowiedzi HTTP. Nie wykonywano masowej zmiany danych TST ani PROD.

## Moduły do wdrożenia

1. **hp-client-helpdesk-web 1.6.4** — zaznaczanie partnerów, obiektów i ofert oraz masowe ustawianie ich flag z postępem i raportem wyników.

Zmiana korzysta z istniejącego API; nie dodaje migracji ani nowej wersji backendu/DTO. Dla istniejących flag sezonowych i eksportu Google nadal obowiązują wymagania wdrożeniowe opisane przy 1.6.2. Nowy Helpdesk POC pozostaje poza zakresem tego wydania.

Odbiór po wdrożeniu: na dwóch kontrolnych rekordach sprawdź włączenie i wyłączenie właściwych flag, ponowne otwarcie po odświeżeniu, zaznaczenie po filtrze i jego wyczyszczenie po zmianie filtra, brak kontrolek dla SUPPORT oraz listę obiektów w karcie partnera. Sprawdź zachowanie dat przerwy i pozostałych danych. Odbiór wykonuj kolejno, zgodnie z zasadą jednego kroku.
