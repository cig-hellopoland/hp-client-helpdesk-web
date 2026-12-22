# Helpdesk • Dashboard → Ostatnia sprzedaż

## 1.6.31 • Wyrównanie przycisków w „Statystykach sprzedaży”

- Wyrównałem „Pobierz z podziałem płatności” z przyciskami „Pobierz” i polami dat. Dałem więcej miejsca sekcji „Sprzedaż w okresie”. Na węższych ekranach przyciski mogą przejść do następnego wiersza.
- Zachowałem zakres raportów, formaty plików i uprawnienia. Wdrożenie dotyczy tylko dotychczasowego Helpdesku.
- Na lokalnym Dashboardzie z danymi przykładowymi odtworzyłem różnicę 13,75 px przy szerokości 2560 px. Po poprawce różnica między przyciskami wyniosła 0 px przy 1920, 2250, 2560 i 2900 px. Sprawdziłem układ w Chrome przy 12 szerokościach od 768 do 2900 px i pobieranie wszystkich trzech raportów. Na koncie obsługi klienta pozostały dwa eksporty.
- Lokalnie sprawdziłem ESLint i kompilację Next 7.0.3. Na Node 10.24.1 z polskimi formatami dat przeszło 397 testów w 45 zestawach.

Paczka `upload_tmp/helpdesk-1631-tst.tar.gz` aktualizuje wydanie 1.6.30. Po przełączeniu na TST sprawdź po odświeżeniu Dashboardu ułożenie przycisków w panelu „Statystyki sprzedaży”.

## 1.6.30 • Własny panel raportu i wybór kolumn

- Umieściłem „Ostatnią sprzedaż” w osobnym panelu pod promowanymi ofertami. Nagłówek, wszystkie filtry, podsumowanie i tabela należą do jednego panelu na całej szerokości Dashboardu.
- Przeniosłem **Wybierz kolumny** na lewą stronę, obok liczby pozycji nad tabelą. Licznik przy przycisku pokazuje liczbę widocznych kolumn i liczbę wszystkich kolumn. Przywracanie pełnego widoku nadal działa przez **Pokaż wszystkie**.
- Przy przycisku **Pobierz CSV** zostawiłem osobne **Kolumny CSV**. Zachowałem zapisane preferencje widoku i eksportu, zakres danych dla każdej roli, obsługę filtrów i sposób wyliczania kwot. Nie trzeba zmieniać kont ani uprawnień.

### Kontrola lokalna 1.6.30

Zbudowałem klienta i serwer Next 7.0.3 na Node 10.24.1. Na Node 10 i Node 24 przeszło po 397 testów w 45 zestawach. Sprawdziłem ESLint i pełny Dashboard w Chrome z testowym API i ośmioma promowanymi ofertami. Przy dziewięciu szerokościach od 768 do 2900 px panel mieścił się na stronie, a przycisk pozostawał obok liczby pozycji. Sprawdziłem profile administratora i obsługi klienta.

Po ukryciu dwóch kolumn i odświeżeniu strony potwierdziłem widok 4/6 i eksport 38/38 na koncie testowym administratora. Przywróciłem sześć kolumn. Po odznaczeniu pola eksportu tabela nadal pokazywała 6/6, a wybór CSV 37/38. Sprawdziłem filtrowanie, pobranie CSV, otwieranie szczegółów datą i klawiaturą oraz dostępność przycisku wysyłki po ukryciu akcji. Nie wysyłałem biletów.

### Wdrożenie 1.6.30 na TST

Przygotowałem paczkę `upload_tmp/helpdesk-1630-tst.tar.gz` dla dotychczasowego Helpdesku na gałęzi `codex/biledo-integration`. Po uruchomieniu i sprawdzeniu kandydata na porcie 18353 operator przełączył Helpdesk z 1.6.29 na 1.6.30. Skrypt zwrócił `HELPDESK_SWITCH_OK 1.6.30 8353`. Wdrożenie nie wymagało zmian w backendach, WordPressie ani bazie danych.

Sprawdziłem bez logowania [Dashboard TST](https://t1.helpdesk.hello-poland.pl/), bony, promocje i partnerów. Wszystkie cztery strony i ich skrypty zwróciły HTTP 200 z identyfikatorem kompilacji `TTMrsE7Wp8oLp8Yr5y9hq`. Potwierdziłem `biledoEnabled=false`. W HTML Dashboardu potwierdziłem osobny panel na pełną szerokość, przyciski **Pobierz CSV** i **Kolumny CSV** obok siebie oraz **Wybierz kolumny** między licznikiem pozycji a tabelą.

Po odświeżeniu Dashboardu na TST operator potwierdził poprawny wygląd panelu 1.6.30. Przy odbiorze raportów bonów pozostaje porównać dane z zamówieniami i potwierdzić na TST niezależność wyboru kolumn na ekranie od ustawień CSV.

## 1.6.29 • Poprawka układu Dashboardu

W wersji 1.6.28 odtworzyłem błąd po odświeżeniu pełnego Dashboardu z profilem administratora. Dwie reguły `.jss2` dotyczyły jednocześnie kontenerów Dashboardu i filtrów raportu. Nagłówki, formularz statystyk i lista ofert ustawiały się w poziomie z wyrównaniem do dolnej krawędzi. W izolowanym podglądzie raportu problem był niewidoczny.

- Nadałem osobne nazwy stylom Dashboardu, eksportów, promowanych ofert i listy zamówień. Usunąłem zbędne style filtrów i włączyłem pozostałe bezpośrednio do elementów raportu.
- Statystyki i wyszukiwanie zamówienia wyświetlam obok siebie, a do 1080 px jedno pod drugim. Ujednoliciłem zapis dat w statystykach do formatu DD.MM.RRRR. Przyciski eksportu działają jak wcześniej.
- Pokazuję do ośmiu promowanych ofert w kolejności od lewej do prawej. Zależnie od szerokości ekranu lista ma cztery, dwie albo jedną kolumnę. Przyciski zarządzania pozostają w nagłówku listy.
- Kliknięcie komórki **Zamówienie**, w tym daty lub wolnego miejsca, otwiera i zamyka szczegóły. Przycisk obsługuje też Enter i spację. Link do bonu i akcje wysyłki zachowały oddzielne obszary. Uprawnienia i ustawienia kolumn pozostają bez zmian.

### Kontrola lokalna 1.6.29

Zbudowałem klienta i serwer Next 7.0.3 na Node 10.24.1. Na Node 10 i Node 24 przeszło po 396 testów w 45 zestawach. Sprawdziłem ESLint dla zmienionych komponentów i testów.

W Chrome uruchomiłem pełną stronę z lokalnej kompilacji produkcyjnej z symulowanym API, testowym profilem i ośmioma ofertami. Dla szerokości 768, 1024, 1121, 1280, 1366, 1441, 1920, 2560 i 2900 px sprawdziłem układ sekcji, szerokość strony i tabeli oraz rozmiar przycisku. Przy 1366 px przycisk zwiększył się z 56 × 20 do 172 × 53 px. Sprawdziłem kliknięcie daty i narożnika komórki, Enter i spację, listę partnerów, okno zmiany kolejności ofert oraz zapamiętanie ukrytych kolumn po odświeżeniu. Przy czterech widocznych kolumnach tabeli eksport administratora nadal pokazywał 38/38. Sprawdziłem wywołania eksportu za okres, z podziałem płatności i za dzień na odpowiedziach testowych oraz widok dla obsługi klienta. Nie wysyłałem biletów.

### Wdrożenie 1.6.29 na TST 20 grudnia 2026

Przygotowałem sam dotychczasowy Helpdesk na gałęzi `codex/biledo-integration` w paczce `upload_tmp/helpdesk-1629-tst.tar.gz`. Nie zmieniałem API, bazy, WordPressa ani backendów.

Operator zbudował wydanie `FavqgFW81IZ4n2ZphWAtN` na `ns3084251` w katalogu `/home/debian/hp_helpdesk_web/hp-helpdesk-web_2026-12-20-20-30_gy49z6__`. Po kontroli na 18353 przełączył Helpdesk na porcie 8353. Skrypt zwrócił `HELPDESK_SWITCH_OK 1.6.29 8353`. Zachowano kontener 1.6.28 pod nazwą `hello_poland_client_helpdesk_web_tst__old_20261220_203238`.

Sprawdziłem przez publiczny adres TST [Dashboard](https://t1.helpdesk.hello-poland.pl/), bony, promocje i partnerów. Wszystkie strony i odpowiadające im skrypty zwróciły HTTP 200. Potwierdziłem właściwy identyfikator kompilacji, obecność poprawki w skrypcie Dashboardu i `biledoEnabled=false`. W otwartej sesji po zalogowaniu potwierdziłem w strukturze strony osobne sekcje statystyk, wysyłki i promowanych ofert (8/8), raport z 14 pozycjami, wybór kolumn tabeli (6/6) i CSV (38/38) oraz przyciski szczegółów zamówień. Kontrolę wizualną i klikanie daty przeprowadziłem lokalnie na danych testowych.

## 1.6.28 • Wybór kolumn i grupowanie zamówień

W dotychczasowym Helpdesku na gałęzi `codex/biledo-integration` zastąpiłem szeroką tabelę sześcioma kolumnami. Każdy wiersz odpowiada jednemu zamówieniu HP. Przy wspólnej płatności zachowałem osobne zamówienia dostawców, aby ponowienie dotyczyło wybranych biletów.

- Kliknięcie numeru zamówienia rozwija typy biletów, daty, ceny, zwroty, dane dostawcy i płatność całego zakupu. Na małych ekranach pola układają się pod sobą.
- **Kolumny tabeli** obok tytułu pokazują liczbę widocznych kolumn. Domyślnie widać wszystkie sześć. Można ukryć **Klienta**, **Bilety**, **Wartość zamówienia**, **Status** i **Akcje**. **Zamówienie** pozostaje widoczne, żeby zawsze można było otworzyć szczegóły.
- Każde kliknięcie zmienia widok od razu. **Gotowe** zamyka okno, a **Pokaż wszystkie** przywraca domyślny układ. Zmiana kolumn zachowuje filtry, stronę i otwarte zamówienie.
- Ustawienia są wspólne dla osób używających tego samego profilu przeglądarki pod tym samym adresem Helpdesku. W localStorage pod kluczem `hp.helpdesk.sales.hiddenColumns.v1` zapisuję tylko nazwy ukrytych kolumn. Gdy przeglądarka blokuje zapis, wybór działa do odświeżenia. Ukrywanie kolumn nie zmienia uprawnień, sum ani wyboru pól w **Kolumnach CSV**.
- **Wyślij ponownie** działa w wierszu zamówienia. Po ukryciu **Akcji** przycisk przenosi się do szczegółów obok **Wyślij na nowy email**. Oba działania dotyczą całego potwierdzonego zamówienia.
- Dla administratorów i roota zachowałem przejście z metody płatności do realizacji bonu. Podział na bon i Tpay oraz zwroty są widoczne dla każdej pozycji. W podsumowaniu uwzględniam obie części zwrotu, bez powtórnego dodawania kwoty Tpay.
- Podstawowe filtry obejmują ID, e-mail, status i dostępną dla danej roli metodę płatności. **Więcej filtrów** zawiera pozostałe filtry pozycji, a licznik pokazuje aktywne kryteria. Daty zakupu, partner, dostawca i środowisko pozostały nad raportem.
- Najpierw filtruję pozycje, potem grupuję po ID zamówienia i wyświetlam po 25 zamówień. Liczba biletów i wartość pozycji dotyczą pasujących pozycji. Wartość zamówienia obejmuje całe zamówienie w zakresie udostępnionym przez API. Wpłatę zliczam raz na zakup, również przy kilku dostawcach. Brak danych historycznych pozostaje oznaczony.
- **Pobierz** i **Kolumny CSV** nadal dotyczą wszystkich pasujących pozycji ze wszystkich stron. Nie zmieniłem interfejsu API, formatu CSV, eksportu okresowego i dziennego w **Statystykach sprzedaży** ani raportów partnerów.

### Kontrola lokalna 1.6.28

Wykonałem testy widoczności kolumn, zapisu i przywracania ustawień, grupowania, filtrowania, sum, dostępu do danych bonu, akcji wysyłki i eksportu. Na Node 24 i na Node 10.24.1 przeszło po 395 testów w 45 zestawach. Do testów na Node 10 użyłem pełnych polskich danych ICU 64.2 oraz limitu 25 sekund na test, bez zmian zależności aplikacji. Klienta i serwer Next 7.0.3 zbudowałem na Node 10.24.1. W Chrome sprawdziłem ukrywanie kolumn, zapamiętanie układu po odświeżeniu i przywracanie pełnego widoku na przykładowych danych.

### Wdrożenie 1.6.28 na TST 20 grudnia 2026

Operator zbudował wersję 1.6.28 na `ns3084251` w katalogu `/home/debian/hp_helpdesk_web/hp-helpdesk-web_2026-12-20-19-55_4b0n3itz`. Po kontroli na porcie 18353 przełączył Helpdesk na porcie 8353. Skrypt zwrócił `HELPDESK_SWITCH_OK 1.6.28 8353`. Poprzedni kontener zachował pod nazwą `hello_poland_client_helpdesk_web_tst__old_20261220_195938`.

O 20.03 czasu polskiego sprawdziłem bez logowania [Dashboard](https://t1.helpdesk.hello-poland.pl/), bony, promocje i partnerów. Wszystkie cztery strony oraz ich skrypty zwróciły HTTP 200. Potwierdziłem identyfikator kompilacji `mCqNgFagjl0Jg3tKupYmG` i `biledoEnabled=false`. Skrypt Dashboardu zawiera wybór kolumn, podsumowanie i oddzielne klucze ustawień tabeli oraz CSV.

## Do sprawdzenia po zalogowaniu

W **Ostatniej sprzedaży** ukryj **Klienta** i **Akcje**, odśwież Dashboard i sprawdź, czy licznik pokazuje 4/6. Rozwiń zamówienie 3224 i sprawdź metodę płatności oraz dostępność przycisku ponownej wysyłki bez wysyłania wiadomości. Przywróć pełny widok przez **Pokaż wszystkie**. Porównaj sumy, filtry i eksport CSV. Sprawdź również zamówienie z bonem i dopłatą oraz link do realizacji.
