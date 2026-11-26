# Katalog Biledo w Helpdesku

Zakładka **Integracje → Biledo** jest dostępna dla administratorów. Wybierz partnera, aby zobaczyć miejsca i wydarzenia. Po wyborze wydarzenia pojawią się jego terminy. Wybór terminu pokaże warianty i ceny B2B.

Import uruchamia operator. Nie ma automatycznego zakładania ani publikowania ofert lub terminów. Przy wielu grupach wybierz grupę miejsc; dla puli nienumerowanej zapis wskazuje także konkretną pulę. Import możesz dodać do istniejącej opublikowanej oferty, ale nowy wariant nadal wymaga osobnego włączenia. Nowa oferta powstaje nieopublikowana. W tle odświeżana jest jedynie dostępność istniejących wariantów.

Zakładka działa przez API backendu HP i korzysta z tego samego logowania co reszta panelu. Po wyborze wariantu podaj ID istniejącego obiektu HP, sprawdź wyświetloną nazwę obiektu, uzupełnij nazwę oferty i cenę detaliczną w PLN, a następnie zapisz wariant. Numer oferty HP pojawi się po zapisie. Wariant jest zapisany z wyłączoną sprzedażą. Oferta robocza pozostaje nieopublikowana.

W formularzu instytucji lub miejsca podaj numer istniejącego rekordu HP albo utwórz rekord z katalogu Biledo. Nowy partner wymaga adresu e-mail. Obiekt należy do partnera przypisanego do instytucji. Po zapisaniu wariantu lub wczytaniu wariantów z istniejącej oferty możesz zmienić cenę, włączyć sprzedaż i sprawdzić wynik synchronizacji. Publikację zmieniasz osobno. Panel zamówień pokazuje stan rezerwacji, wpłaty i dostarczenia. Kopię biletu wysyła na adres kupującego.

## Sprawdzenie duplikatów przed importem

Formularze pokazują podobne rekordy HP i pozwalają wybrać „Podepnij istniejący”. Partnerów można dodatkowo wyszukać po e-mailu lub NIP, obiekty po nazwie, mieście lub ulicy, a oferty po nazwie w wybranym obiekcie. Zachowano możliwość wpisania znanego ID. Obiekt innego partnera, zablokowany rekord oraz oferta innego dostawcy lub innego źródła mają wyłączony wybór i opis przyczyny.

Jeżeli podobne rekordy nie są właściwe, zaznacz „Sprawdziłem podobne rekordy — chcę utworzyć nowy”, a następnie zapisz. Nie ma automatycznego scalania ani przepinania ofert HT na Biledo. Po zmianie nazwy, e-maila lub obiektu trzeba ponowić „Sprawdź istniejące rekordy”. Błąd odczytu blokuje tworzenie nowego rekordu. Backend ponownie sprawdza listę przy zapisie i wymaga odświeżenia, jeżeli w międzyczasie zmienił ją inny import. Pokazujemy do 50 wyników; szukanie dokładniejszej nazwy lub identyfikatora wyświetla dodatkowe trafienia z pierwszeństwem.

Backend trzeba wdrożyć przed tą wersją Helpdesku. Rozszerzenie sprawdzania konfliktów nie wymaga migracji bazy ani zmian WordPressa.

Na środowisku testowym najpierw należy udostępnić w backendzie HP endpointy katalogu i skonfigurować konto sandbox Biledo. Następnie można wdrożyć Helpdesk i sprawdzić przebieg od wyboru partnera do cennika na koncie administratora.

Panel zamówienia pokazuje również środowisko oraz powód weryfikacji. Dla opłaconego zamówienia w stanie weryfikacji można zlecić sprawdzenie u dostawcy i odzyskanie biletów. HP wyda je po potwierdzeniu opłacenia istniejącego zakupu przez dostawcę. Przypadki chargebacku, rozbieżności kwot i nieznanej przyczyny wymagają ręcznego wyjaśnienia. Wynik operacji odświeża panel.

## Zwroty sandbox

Po odczytaniu wydanego zamówienia sekcja „Bilety i zwroty” pokazuje bilety dostawcy i kwoty detaliczne. Podaj uzasadnienie i wybierz bilet do zwrotu. Odczyt panelu nie zgłasza zwrotu. System zapisuje zlecenie, oczekuje na zatwierdzenie przez Biledo, a następnie zwraca cenę tego biletu w TPay sandbox. Pozostałe bilety pozostają dostępne. Przy zwrocie całości końcowy stan to `REFUNDED`.

„Sprawdź stan zwrotu” odpytuje istniejącą operację. Przy `REVIEW` i utraconej referencji płatności można podać **istniejącą** referencję zwrotu z TPay dla konkretnego biletu. Backend sprawdzi zgodność zamówienia, kwoty i waluty. Nie ponawiamy niejednoznacznej dyspozycji finansowej. Biledo może nie zatwierdzić zwrotu; samo zgłoszenie nie oznacza zwrotu pieniędzy. Funkcja pozostaje ograniczona do sandboxa obu systemów. Pełny odbiór wymaga działającego zamówienia testowego Biledo.

Automatyczne sprawdzanie zwrotów i obsługa kolejki maili odbywają się **co 10 minut**. „Odśwież listę” odczytuje stan zapisany w HP; nie zgłasza ponownie zwrotu. Ręczne sprawdzenie operacji Biledo/TPay pozostaje osobną akcją.

Po zakończeniu zwrotu TPay backend wysyła na adres kupującego potwierdzenie dla danego biletu z jego kwotą. Panel pokazuje stan maila: oczekiwanie, wysyłkę w toku, wysłanie z datą lub konieczność sprawdzenia. Oznaczenie wysłania potwierdza przyjęcie przez SMTP, nie przeczytanie wiadomości. Sandbox wysyła treść testową z prefiksem `[TEST]`.

Jeśli mail wymaga sprawdzenia, najpierw sprawdź doręczenie i odśwież listę. Aby świadomie ponowić wysyłkę, zaznacz potwierdzenie przy właściwym bilecie i wybierz „Wyślij potwierdzenie zwrotu”. Nie ponawia to zwrotu pieniędzy. Po niejasnej odpowiedzi panel zachowuje identyfikator próby, aby nie wysłać przypadkowo kolejnej kopii; ponowny odczyt listy pozwala podjąć nową decyzję na podstawie aktualnego statusu. Po sukcesie przycisk znika. Poprzednia próba mogła dotrzeć mimo błędu — ponawiaj dopiero po sprawdzeniu. Brak adresu kupującego wymaga uzupełnienia danych przed wysyłką.

Ta wersja wymaga migracji `add_external_refund_delivery.sql` i backendu obsługującego stan maila. Kolejność: baza HP → backend HP → Helpdesk. Nie wymaga dodatkowej zmiany WordPressa ani HT.
