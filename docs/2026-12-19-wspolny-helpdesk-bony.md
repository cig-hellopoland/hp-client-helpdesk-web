# Jeden Helpdesk na TST dla bonów i Biledo

Połączyłem moduł bonów z obecnym Helpdeskiem HP na gałęzi `codex/biledo-integration`. Zachowałem wariant bonów na `develop`. Zmiany dotyczą dotychczasowej aplikacji Next.js. Nowy Helpdesk POC pozostaje poza tym wdrożeniem.

Na TST zostaje jeden backend HP, jeden obecny Helpdesk i jeden WordPress pod `t1.hello-poland.pl`. Na czas odbioru bonów na TST zastępujemy POC C wersją portalu zgodną z działającą produkcją, z dodaną obsługą bonów. Po akceptacji biznesu, wdrożeniu i sprawdzeniu bonów na PROD przywracamy POC C na TST.

## Podgląd i szkice w Helpdesku 1.6.34

W **Konfiguracji** kliknij **Pokaż konfigurację**, żeby obejrzeć aktualne ustawienia bez otwierania szkicu. W **Historii wersji** użyj **Podglądu**, aby sprawdzić także propozycję, zaplanowaną zmianę lub wersję archiwalną. W podglądzie są kwoty, limity, sprzedaż, motywy, warianty, komunikat, kolejność atrakcji i wersje dokumentów.

- **Edytuj** otwiera istniejący szkic. Podaj powód i kliknij **Zapisz zmiany**. Numer szkicu zostaje ten sam. **Kopiuj** tworzy po zapisaniu osobny szkic.
- **Usuń szkic** otwiera potwierdzenie z numerem i dotychczasowym powodem. Wpisz powód usunięcia i wybierz **Potwierdź usunięcie** lub **Anuluj**. Usunięcia szkicu nie można cofnąć.
- Po publikacji, także z terminem w przyszłości, edycja i usunięcie są zablokowane. W razie równoczesnej zmiany odśwież widok przed kolejną próbą. Dotychczasowe uprawnienia pozostają bez zmian.

W wyborze atrakcji po lewej stronie jest katalog z wyszukiwarką i liczbą wyników, po prawej wybrane miejsca. Na małym ekranie listy są jedna pod drugą. Wybierz numer pozycji lub użyj strzałek. Krzyżyk usuwa pozycję z listy. Przycisk **Cofnij** przywraca ostatnią usuniętą atrakcję do czasu kolejnej zmiany listy. Nie przywraca skasowanego szkicu. Przy sezonowym zamknięciu obok miejscowości pojawia się ostrzeżenie.

Sprawdziłem lokalną kompilację i 407 testów na Node 10.24.1. Na przykładowych danych przetestowałem podgląd, zapis, zmianę kolejności, edycję, potwierdzenie usunięcia i anulowanie. Instrukcja dla zespołu opisuje wybór atrakcji na stronie 5, a pracę ze szkicem na stronie 7.

### Przełączenie Helpdesku 1.6.34 na TST 21 grudnia 2026

Po wdrożeniu HP 2.0.20.60 operator zainstalował na `ns3084251` paczkę `upload_tmp/helpdesk-1634-tst.tar.gz`. Po kontroli na porcie 18353 przełączył Helpdesk z wersji 1.6.33 na 1.6.34. Skrypt zwrócił `HELPDESK_SWITCH_OK 1.6.34 8353`. Przed przełączeniem i po nim strony oraz skrypty bonów, Dashboardu, promocji i partnerów przeszły kontrolę. Kopia poprzedniego kontenera to `hello_poland_client_helpdesk_web_tst__old_20261221_130606`.

Sprawdziłem bez logowania [stronę bonów w Helpdesku TST](https://t1.helpdesk.hello-poland.pl/helpdesk/gift-vouchers) i jej skrypt. Oba zwróciły HTTP 200 dla kompilacji `NIguT7BJcOn2TUY1BHMpd`. W skrypcie potwierdziłem obecność podglądu konfiguracji, edycji i usuwania szkiców oraz nowego wyboru atrakcji. Nie zmieniałem danych na TST. Karuzela na stronie klienta wymaga osobnego wdrożenia WordPressa.

## Wybór atrakcji na stronie bonów

W **Bony podarunkowe → Konfiguracja → Nowy szkic → Atrakcje na stronie bonów** wyszukaj obiekt po nazwie lub miejscowości. Działa też zapis bez polskich znaków, np. „torun”. Kliknij **Dodaj**, ustaw kolejność strzałkami, a niepotrzebne pozycje usuń przyciskiem **Usuń**. Usunięcie dotyczy tylko tej listy. Można wybrać do 100 różnych obiektów. Pusta lista ukrywa sekcję „Bonem zapłacisz za bilety na przykład do:”. Wybrane przykłady nie ograniczają realizacji bonu.

Wpisz powód, zapisz szkic i wybierz **Porównaj i opublikuj**. Po zmianie listy sprawdź nazwy, miejscowości i kolejność w kolumnie **Po publikacji**. Po wejściu wersji w życie sprawdź stronę zakupu bonu. WordPress pomija obiekty niedostępne, sezonowo nieczynne i bez ceny.

Helpdesk pobiera katalog z istniejącego `GET /sights`. W razie błędu kliknij **Spróbuj ponownie**. Poprzedni wybór zostaje zachowany, także przy braku obiektu w katalogu. Zastępczy numer pomaga rozpoznać taką pozycję. Wyszukiwarka pomija obiekty zablokowane i nieopublikowane. Zachowałem uprawnienia do konfiguracji oraz format uporządkowanej listy `presentation.featuredSightIds`. Zmiana nie wymaga migracji, nowego backendu ani ponownego zapisywania wcześniejszych wersji.

## Wydanie TST 1.6.33

W podpowiedzi przy wyborze atrakcji podałem aktualny nagłówek ze strony zakupu. Wersja 1.6.33 zawiera też wybór i porządkowanie atrakcji z 1.6.32. Kandydata 1.6.32 można zastąpić bez przełączania na port 8353. Paczka Helpdesku to `upload_tmp/helpdesk-1633-tst.tar.gz`. Zmianę nagłówka na stronie klienta zawiera paczka WordPressa `bony-hp-tst-atrakcje-r2.tar.gz`. Sam tekst nie wymaga zmiany zasad. Przy pustej liście do pokazania sekcji nadal trzeba wybrać atrakcje i opublikować szkic.

### Przełączenie na TST 21 grudnia 2026

Na `ns3084251` kandydat 1.6.33 zastąpił kandydata 1.6.32. Po kontroli na porcie 18353 operator przełączył Helpdesk na port 8353. Skrypt zwrócił `HELPDESK_SWITCH_OK 1.6.33 8353`. Kontrole stron i skryptów bonów, Dashboardu, promocji i partnerów przeszły przed przełączeniem i po nim. Kopia poprzedniego kontenera to `hello_poland_client_helpdesk_web_tst__old_20261221_114806`.

Sprawdziłem bez logowania [stronę bonów w Helpdesku TST](https://t1.helpdesk.hello-poland.pl/helpdesk/gift-vouchers). Strona i jej skrypt zwróciły HTTP 200. Potwierdziłem numer kompilacji `AYSYTW7U3bFTLvMl0kL70`, obecność wyboru atrakcji i nowego nagłówka w skrypcie. Wdrożenie WordPressa R2 i sprawdzenie opublikowanej listy na stronie klienta to osobne kroki.

## Wydanie TST 1.6.32

Przygotowałem paczkę `upload_tmp/helpdesk-1632-tst.tar.gz` dla wersji 1.6.30 lub 1.6.31. Zawiera też wyrównanie przycisków eksportu na Dashboardzie z 1.6.31. Na Node 10.24.1 sprawdziłem kompilację Next 7.0.3 i 402 testy w 46 zestawach. W przeglądarce z danymi przykładowymi sprawdziłem wybór, kolejność i porównanie. Instrukcja dla zespołu pokazuje wybór na stronie 5 i porównanie na stronie 7.

## Wyłączenie Biledo w Helpdesku

W istniejącym obiekcie `public` konfiguracji dodaj pole `"biledoEnabled": false`. Pozostaw pozostałe pola, zwłaszcza `public.axios`. W dotychczasowym wariancie wdrożenia TST plik na hoście to `/srv/helpdesk/tst/config.json`. Kontener czyta go jako `/data/etc/config.json` przez `CONFIG_PATH`. Przed zmianą sprawdź zamontowany plik. Poniższe wartości dotyczą wyłącznie Helpdesku.

| Ustawienie | Działanie |
|---|---|
| `public.biledoEnabled = false` | Ukrywa „Integracje”, import na karcie obiektu i przejście do katalogu z oferty. Zapisany adres otwiera komunikat o wyłączeniu bez pobierania danych integracji. |
| `public.biledoEnabled = true` | Przywraca moduł Biledo z dotychczasową kontrolą ról. |
| Brak ustawienia | Zachowuje dotychczasowe działanie z włączonym Biledo. |
| `HELPDESK_BILEDO_ENABLED=false` lub `true` | Zmienna środowiskowa procesu ma pierwszeństwo przed plikiem. Jeśli jest ustawiona, jej zmiana może wymagać odtworzenia kontenera. |

Przy pierwszym wdrożeniu potrzebny jest wspólny build Helpdesku zawierający także `next.config.js`, `config/biledoFeature.js` i nowe moduły aplikacji. Jeśli aktualizujesz listę zawartości wcześniejszej paczki, uwzględnij te pliki. Po zmianie samego ustawienia w pliku uruchom ponownie proces Helpdesku i odśwież otwarte karty. Sprawdziłem lokalnie obie wartości na tym samym buildzie oraz pierwszeństwo zmiennej środowiskowej.

### Zakres przełącznika

- Wyłącza widok integracji, w tym importy, jej panel zamówień i zwrotów oraz odnośniki do tych operacji. Po odświeżeniu widok z parametrem `?period=...` również nie uruchamia importu.
- Pozostawia dane dostawcy w katalogu, raportach i wyszukiwarce zakupów. Etykieta dostawcy pochodzi z HP. Oferta Biledo zachowuje blokadę zakładania pul HelloTicket. Typowe oferty HelloTicket działają jak wcześniej.
- Nie zmienia uprawnień API, nie wyłącza integracji w backendzie, kolejek, przyjmowania płatności ani sprzedaży na WP. Wcześniej uruchomione zadania mogą zostać dokończone. To przełącznik funkcji interfejsu. Bezpośrednie wywołania API nadal kontroluje backend.

## Bony i raporty

Pozycja **Bony podarunkowe** prowadzi do `/helpdesk/gift-vouchers` przy obu ustawieniach. Korzystają z niej `ADMIN` oraz `ROOT`. Nie trzeba zmieniać kont. Są dostępne zamówienia, wyszukiwanie, historia, blokada, ponowienie wysyłki, obsługa dokumentów firmowych, zwroty, sprawy do wyjaśnienia, konfiguracja i sześć raportów z CSV. Publiczna sprzedaż ma odrębną konfigurację w opublikowanych zasadach bonów.

Na Dashboardzie zachowałem identyfikatory dostawców, oznaczenia wspólnego zakupu i rozliczanie wpłaty raz na zakup. Dla administratorów dodałem metodę płatności, podział pozycji między bon i Tpay, oba rodzaje zwrotów, kwotę po zwrotach i przejście do realizacji. Dotychczasowy CSV nadal działa. Eksport okresu z podziałem płatności wymaga obsługi `format=funding-v1` przez backend. Podział na bon i Tpay dotyczy każdej pozycji. Nie sumujemy ponownie powtarzanych danych o całym zakupie.

Test kontrolny obejmuje zakup o wartości 100 zł, trzy pozycje i dwóch dostawców. Części z bonu sumują się do 75 zł, dopłata wynosi 25 zł. Podsumowanie ujmuje wpłatę 25 zł raz. Niezależnie od tego zwrot biletu za 100 zł opłaconego bonem o nominale 150 zł odtwarza 100 zł.

## Kolejność na TST

1. Baza i wspólny backend HP muszą obsługiwać model bonów, API, rozliczanie płatności i dotychczasowe operacje Biledo. Ukrycie panelu nie zastępuje przygotowania API.
2. Wdrożyć jeden obecny Helpdesk. Na czas odbioru bonów ustawić `public.biledoEnabled` na `false`. Sprawdzić dostęp administratora do bonów, brak menu i akcji importu, zablokowany adres bezpośredni, podgląd wcześniejszych transakcji i działanie pul HT.
3. Zachować stan POC C i uruchomić na obecnym WP TST wersję zgodną z PROD rozszerzoną o bony. Zachować testowe adresy, API, bramkę i przechwytywanie poczty. Przełącznik Helpdesku nie wpływa na widoczność ofert zewnętrznych w portalu. Przed odbiorem potwierdzić, że wersja portalu obsługuje oferty pokazywane testerom.
4. Po akceptacji biznesu wdrożyć i sprawdzić bony na PROD. Następnie odtworzyć POC C na TST, przywrócić poprzednie ustawienie Biledo w Helpdesku i zrestartować go. Potwierdzić wspólny koszyk, dostęp do integracji, historię bonów oraz zgodność raportów.

## Sprawdzenie lokalne

Zbudowałem klienta i serwer Next. Przeszło 388 testów Jest w 45 zestawach. W konfiguracji webpacka i Jesta wskazałem tę samą kopię Reacta dla komponentów i mechanizmu renderowania. Dwie kopie w lokalnych zależnościach powodowały błąd podczas otwierania modułu bonów.

Uruchomiłem build lokalnie z plikiem JSON i wyłączonym Biledo. Następnie uruchomiłem go ponownie z włączonym Biledo przez zmienną środowiskową. Chrome w obu przypadkach pobrał zamówienia i konfigurację bonów z symulowanego API. Bezpośrednie wejście do integracji przy wyłączonej funkcji pokazało komunikat i nie pobrało katalogu. Po włączeniu nastąpiło zapytanie o partnerów. Sprawdziłem również zachowanie pełnego zestawu lokalnych zmian dotyczących darmowych biletów.

Przygotowanie dotyczy lokalnej wersji aplikacji. Nie wykonywałem zmian na serwerze ani rzeczywistych transakcji.

## Wydanie TST 1.6.26 z 20 grudnia

Aktualna paczka pierwszej instalacji to `bony-hp-tst-2056-1626`. Zmniejszyłem liczbę tabel w backendzie 2.0.20.56 z 14 do 11. Zostawiłem ten sam kontrakt i ZIP obecnego Helpdesku 1.6.26.

W konfiguracji ustawiłem domyślną wersję PDF i maila `v1` i dopasowałem walidację limitów. Usunąłem wywołanie `Object.fromEntries` przy ładowaniu formularza ze względu na Node 10 na TST. Do paczki dołączyłem obsługę przełącznika Biledo. Kolejność wdrożenia i kontrolę po przełączeniu opisuje `README.md` paczki `bony-hp-tst-2056-1626`.

### Kontrola kandydata na TST

20 grudnia o 14.30 operator zbudował wersję 1.6.26 na porcie 18353. Potwierdziłem w przesłanym logu kompilację `cbx4FXCWh6DTnXwT2IqEs` w katalogu `/home/debian/hp_helpdesk_web/hp-helpdesk-web_2026-12-20-14-30_37yizhhg`. Poprzedni kandydat pozostał pod nazwą `hello_poland_client_helpdesk_web_tst__candidate__before_37yizhhg`. Aktywny kontener na porcie 8353 pozostał bez zmian.

Strony bonów, pulpitu, promocji i partnerów zwróciły HTTP 200, a serwowane pliki JS były zgodne z kompilacją. W przekazanej paczce skrypty 30 i 31 wypisują `PARTNERS_PAGE_OK` zarówno dla promocji, jak i dla partnerów. W generatorze kolejnych paczek rozdzieliłem te komunikaty. Kontrola stron nie obejmuje operacji po zalogowaniu.

### Przełączenie Helpdesku na TST

20 grudnia 2026 o 14.40 operator przełączył aktywny Helpdesk na wersję 1.6.26. Skrypt zwrócił `HELPDESK_SWITCH_OK 1.6.26 8353` po sprawdzeniu czterech stron i ich plików JS na porcie 8353. Poprzedni kontener zachował pod nazwą `hello_poland_client_helpdesk_web_tst__old_20261220_144013`.

Sprawdziłem [stronę bonów na TST](https://t1.helpdesk.hello-poland.pl/helpdesk/gift-vouchers) bez logowania. Strona i skrypt modułu zwróciły HTTP 200. W HTML potwierdziłem identyfikator kompilacji `cbx4FXCWh6DTnXwT2IqEs` oraz `biledoEnabled=false`. Kontrolę ustawień i uprawnień po zalogowaniu wykonujemy osobno, przed publikacją zasad sprzedaży.

### Publikacja pierwszej oferty testowej

Po publikacji przez operatora 20 grudnia 2026 o 16.04 czasu polskiego sprawdziłem [ofertę w API TST](https://t1.api.hello-poland.pl/v1/market/gift-vouchers/offer). Otrzymałem HTTP 200 i `salesEnabled=true`. Potwierdziłem ważność 12 miesięcy, nominały 50–1000 zł co 10 zł, limit 20 bonów do 20 000 zł, oba motywy, dwa warianty kwoty i komunikat „Bon Testowy”. W tym samym odczycie WordPress pozostawał w trybie podglądu. Aktywacja formularza w WP jest osobnym krokiem.
