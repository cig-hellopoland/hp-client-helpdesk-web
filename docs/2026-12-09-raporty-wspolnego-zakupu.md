# Raport sprzedaży — Helpdesk 1.6.19

Przygotowano na branchu Biledo, bez wdrożenia na TST. Wspólne i dotychczasowe zakupy są pokazywane w jednym raporcie.

Dodałem osobne liczniki zakupów klienta, zamówień dostawców i biletów. Wartość widocznych pozycji oraz zakończone zwroty pozostają oddzielone od zarejestrowanych wpłat całych powiązanych zakupów. Wpłaty grupuję przez stabilny `purchaseKey`, a stare zamówienia przez ich własny identyfikator. Nie traktuję kilku dzieci jako kilku płatności.

Tabela i CSV pokazują wartość całego zakupu, kwotę wpłaty i jej stan. Kwoty zakupu i wpłaty wyświetlam/eksportuję raz na zakup; wartość zamówienia w CSV raz na zamówienie dostawcy. Pierwszy wiersz ustalam po filtrowaniu, więc wybranie tylko Biledo albo jednego biletu nie gubi kwoty. Zachowuję wybór kolumn operatora, dostawców, kwoty B2B i zwroty.

Wspólna wpłata może obejmować pozycje spoza filtra; informuję o tym obok podsumowania. Kwoty wpłat są kwotami zarejestrowanymi przed odjęciem zwrotów, a nie saldem bankowym. Wartość wszystkich widocznych pozycji obejmuje wybrane stany raportu; do przeglądu wydanych biletów służy istniejący filtr.

Dla historycznych zamówień HT bez zapisu kwoty wpływu pokazuję brak danych zamiast domyślnej wpłaty. Ograniczony raport partnera/obiektu nie otrzymuje pełnej wpłaty ani odnośnika do całego koszyka. W takim widoku nie pokazuję zera jako informacji o braku płatności. Bezpieczny skrót nadal pozwala pogrupować dostępne części. Stany wpłaty, kwoty i numer zakupu mają działające filtry.

Kolejność wdrożenia: **backend 2.0.20.41 → Helpdesk 1.6.19**. Wymagana wcześniejsza migracja `add_shared_purchase.sql`, bez nowego SQL i zmiany WP. Konta nie wymagają nowych uprawnień. Pakiety backendu i Helpdesku przygotowuje użytkownik.

Lokalnie sprawdziłem testy podsumowania, starego i nowego CSV, filtrów oraz podglądu wspólnego zakupu. ESLint uwzględnia końce linii Windows. Szczegóły kontraktu, dat, zakresów i testów PostgreSQL są w dokumencie backendu `docs/2026-12-09-raporty-wspolnego-zakupu.md`.

Wynik końcowy: 45 testów Helpdesku i 40 testów backendu przeszło. Odbiór wdrożonego TST pozostaje osobnym krokiem użytkownika.
