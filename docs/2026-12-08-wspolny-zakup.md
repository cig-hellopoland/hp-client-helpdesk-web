# Wspólny zakup — Helpdesk 1.6.18

Przygotowano lokalnie na branchu Biledo, bez wdrożenia i prawdziwych zakupów.

W Integracje → Biledo → Zamówienia i zwroty dodałem podgląd wspólnego zakupu HP. Pokazuję jedną wpłatę, łączną cenę oraz stan, numer i wartość każdej części u dostawcy. To wartości ewidencyjne biletów; klient opłaca całość jedną transakcją naszego TPay.

Z części zewnętrznej przechodzę do dotychczasowego panelu biletów i zwrotów, który pobiera dane wybranego zamówienia. Lista obsługuje kody dowolnych dostawców. Przy problemie po wyjaśnieniu wszystkich części mogę uzgodnić zapisany status nadrzędny. Ta czynność nie ponawia rezerwacji, płatności ani payoff.

Raport sprzedaży otrzymał numer wspólnego zakupu, filtrowanie i eksport tej kolumny. Kwoty wierszy pozostają wartościami zamówień dostawców i nie powielają całej kwoty pobranej przez TPay. Backend udostępnia odnośnik do całego zakupu wyłącznie rolom `root`, `admin`, `helpdesk_support`, zachowując zakres danych partnerów. Nie dodaję nowych uprawnień ani nie zmieniam kont.

Kolejność wdrożenia: migracja `add_shared_purchase.sql` → backend 2.0.20.40 z konfiguracją rezerwacji → Helpdesk 1.6.18 → WP `20261208-shared-purchase-r1`. Backend i Helpdesk użytkownik buduje/wdraża sam. Pełny opis protokołu, ograniczeń i polecenie migracji: dokument backendu `docs/2026-12-08-wspolny-zakup.md`.

Sprawdziłem lokalnie testy podglądu wspólnego zakupu, istniejącego panelu zamówienia i katalogu oraz raportu sprzedaży; ESLint dla zmienionych komponentów z pominięciem reguły końców linii CRLF na Windows. Odbiór rzeczywistego procesu na TST pozostaje osobnym krokiem po wdrożeniu.
