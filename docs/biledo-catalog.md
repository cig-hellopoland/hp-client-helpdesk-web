# Katalog Biledo w Helpdesku

Zakładka **Integracje → Biledo** jest dostępna dla administratorów. Wybierz partnera, aby zobaczyć miejsca i wydarzenia. Po wyborze wydarzenia pojawią się jego terminy. Wybór terminu pokaże warianty i ceny B2B.

Import uruchamia operator. Nie ma automatycznego zakładania ani publikowania ofert lub terminów. Przy wielu grupach wybierz grupę miejsc; dla puli nienumerowanej zapis wskazuje także konkretną pulę. Import możesz dodać do istniejącej opublikowanej oferty, ale nowy wariant nadal wymaga osobnego włączenia. Nowa oferta powstaje nieopublikowana. W tle odświeżana jest jedynie dostępność istniejących wariantów.

Zakładka działa przez API backendu HP i korzysta z tego samego logowania co reszta panelu. Po wyborze wariantu podaj ID istniejącego obiektu HP, sprawdź wyświetloną nazwę obiektu, uzupełnij nazwę oferty i cenę detaliczną w PLN, a następnie zapisz wariant. Numer oferty HP pojawi się po zapisie. Wariant jest zapisany z wyłączoną sprzedażą. Oferta robocza pozostaje nieopublikowana.

W formularzu instytucji lub miejsca podaj numer istniejącego rekordu HP albo utwórz rekord z katalogu Biledo. Nowy partner wymaga adresu e-mail. Obiekt należy do partnera przypisanego do instytucji. Po zapisaniu wariantu lub wczytaniu wariantów z istniejącej oferty możesz zmienić cenę, włączyć sprzedaż i sprawdzić wynik synchronizacji. Publikację zmieniasz osobno. Panel zamówień pokazuje stan rezerwacji, wpłaty i dostarczenia. Kopię biletu wysyła na adres kupującego.

## Sprawdzenie duplikatów przed importem

Formularze pokazują podobne rekordy HP i pozwalają wybrać „Podepnij istniejący”. Partnerów można dodatkowo wyszukać po e-mailu lub NIP, obiekty po nazwie, mieście lub ulicy, a oferty po nazwie w wybranym obiekcie. Zachowano możliwość wpisania znanego ID. Od backendu 2.0.20.32 obiekty są podpowiadane i wyszukiwane wyłącznie wśród obiektów powiązanego partnera HP; obiekty innych partnerów nie pojawiają się na liście. Zablokowany rekord oraz oferta innego dostawcy lub innego źródła mają wyłączony wybór i opis przyczyny. Niezgodne, wcześniej zapisane powiązanie obiektu daje komunikat konfliktu i blokuje import.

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

## Ergonomia importu — 1.6.9, 30.11.2026

Zakładka rozdziela dwa zadania: **Import ofert** oraz **Zamówienia i zwroty**. Panel zamówień otwieramy dopiero na drugiej zakładce; przejście między nimi zachowuje rozpoczęty formularz importu.

Import składa się z czterech kroków:

1. **Partner:** wybierz partnera Biledo, a następnie istniejący rekord HP albo świadomie dodaj nowego. Nowy partner wymaga e-maila oraz poprawnego sprawdzenia duplikatów. Wpisanie znanego ID jest dostępne pod rozwijaną opcją.
2. **Obiekt:** krok jest dostępny dopiero po powiązaniu partnera. Wybierz miejsce Biledo i powiąż je z obiektem właściwego partnera w HP. Backend wymaga powiązanego partnera do wyszukiwania obiektów; poprzedni ekran pozwalał wywołać tę operację zbyt wcześnie. Nie usunięto kontroli właściciela po stronie backendu.
3. **Oferta i termin:** wybierz wydarzenie, przyszły termin i wariant. Wybrane wydarzenie i termin zwijają się do krótkiego podsumowania z akcją zmiany. Brak terminów ma wyjaśnienie i wskazanie dalszej czynności. Minione/niedostępne terminy i terminy innego wybranego obiektu mają wyłączony wybór z opisem przyczyny.
4. **Zapis i publikacja:** obiekt jest już potwierdzony i nie trzeba powtarzać jego ID. Sprawdź istniejące oferty, nazwę, pulę i cenę dla klienta HP. Zapisz wariant, następnie osobno włącz go, zapisz ustawienia i zatwierdź publikację. Cena zakupu B2B pozostaje oddzielna.

W każdym kroku widać podsumowanie partnera, obiektu, wydarzenia, terminu i biletu oraz informację o powiązaniu z HP. Można wracać do poprzednich kroków bez utraty ceny. Zmiana partnera/obiektu usuwa zależne wybory, więc nie da się zapisać wariantu ze starego kontekstu. Podczas trwającego zapisu nawigacja procesu jest zablokowana. Sam wybór, odczyt katalogu i sprawdzenie duplikatów nie tworzą rekordów i nie publikują ofert.

Wersja wymaga wdrożenia **tylko Helpdesku 1.6.9** z brancha `codex/biledo-integration`; używa istniejącego API integracji. Nie przygotowano paczki ani nie wykonywano wdrożenia na serwerze.

Weryfikacja lokalna: 21 testów Biledo (import, kolejność powiązań, duplikaty, zwroty, poczta i uprawnienia), ESLint oraz przejście procesu w przeglądarce na kontrolowanych danych. Sprawdzono puste terminy, przejście wstecz, oddzielną zakładkę zamówień, zapis bez automatycznego włączenia/publikacji oraz widok 1600×1000 i 390×844 bez przewijania poziomego. Zrzuty: `output/biledo-ux/01-partner-desktop.png` do `06-zapisany-wariant-mobile.png` w głównym katalogu HelloPoland. To lokalny podgląd z atrapą API i uproszczonym otoczeniem Layout; rzeczywiste wyszukiwanie i zapis na TST wymagają odbioru po wdrożeniu.


## Rekordy już obecne w HP — 1.6.10, 30.11.2026

Partner, obiekt i oferta mogą już istnieć w HP. Ekran rozróżnia:

- **Już powiązany z HP** — backend zwrócił zapisane powiązanie Biledo z konkretnym rekordem HP. Pokazujemy nazwę i ID. Poprawny, dostępny rekord można wykorzystać bez ponownego tworzenia ani zapisu powiązania.
- **Znaleziono rekordy w HP — sprawdź zgodność** — są wyniki wyszukiwania, ale podobieństwo nazwy nie dowodzi tożsamości. Operator sprawdza dane, wybiera rekord i zatwierdza powiązanie lub zapis wariantu.
- **Istnieje w HP · powiązany z Biledo** — partner/obiekt ma potwierdzone powiązanie; można przejść dalej. Oznaczenie nie twierdzi, że rekord powstał podczas bieżącego importu.

Listy partnerów, obiektów i wydarzeń pokazują ID potwierdzonych powiązań sprawdzonych w tej sesji, także po zmianie wyboru i rozpoczęciu kolejnego importu. Nie odczytujemy osobno każdego rekordu całego katalogu. Pozycje jeszcze niesprawdzone mają informację „HP: sprawdź po wyborze” lub dla ofert „HP: sprawdź przy zapisie”, a nie oznaczenie nieobecności w HP. Ponowny wybór wymaga aktualnego odczytu i nie odblokowuje dalszego kroku wyłącznie na podstawie zapamiętanego oznaczenia. Ofertę rozpoznajemy w kontekście partnera, obiektu i wydarzenia, a nie samej nazwy.

W kroku zapisu pokazujemy, czy wariant trafi do istniejącej oferty HP, czy powstanie nowa oferta robocza. Wynik zapisu korzysta z flag backendu `createdOffer`/`createdVariant`: rozróżnia utworzenie oferty, dodanie wariantu oraz wariant już istniejący. Podsumowanie pokazuje ID oferty HP. Zapisane powiązanie do zablokowanego lub niezgodnego rekordu nadal jest widoczne, ale nie jest automatycznie używane; przyczyna blokady pozostaje na ekranie. Publikacja i włączenie wariantu wymagają osobnej decyzji.

Wdrożenie tej zmiany: **tylko Helpdesk 1.6.10**, na dotychczasowym backendzie Biledo z endpointami sprawdzania konfliktów. Bez nowej migracji bazy ani zmian WP. Weryfikacja lokalna: 26 testów Biledo oraz ESLint zmienionych plików. Testy obejmują zapisane i podobne rekordy, zablokowane powiązanie, ponowny import oraz trzy wyniki zapisu oferty/wariantu; nie zastępują odbioru na TST.

Sprawdzono też rzeczywiste komponenty w lokalnej przeglądarce Chromium na danych zastępczych: cały proces, zachowanie ceny przy powrocie, oddzielne zakładki i ekran 390 × 844 bez poziomego przewijania. Podglądy zapisano w nadrzędnym `output/biledo-ux/`; nie są to zrzuty z TST ani potwierdzenie działania API na serwerze.


## Zwykłe listy i szczegóły — Helpdesk 1.6.11

Oznaczenia są dostępne także poza zakładką integracji:

- na liście partnerów i w edycji partnera;
- na liście obiektów (również w partnerze) i w edycji obiektu;
- na liście ofert, liście ofert w obiekcie i w edycji oferty.

Pod nazwą w tabeli pokazujemy **Powiązania** dla partnera/obiektu lub **Dostawca biletów** dla oferty. W szczegółach ta sama informacja jest w wyróżnionej sekcji „Systemy biletowe” nad zakładkami. Powiązania obejmują systemy przypisane bezpośrednio lub przez oferty; istniejący rekord HP może mieć jednocześnie HelloTicket, Biledo i kolejnego dostawcę. Obiekt nie przejmuje automatycznie wszystkich powiązań partnera. Dla oferty pokazujemy jej dostawcę, bez zastępowania go powiązaniem partnera/obiektu.

Nazwy dostawców pochodzą z backendowego słownika, bez listy dwóch dostawców w kodzie UI. Pokazujemy środowiska, np. „Biledo (sandbox)” i „Nowy system (produkcja)”. Brak powiązań oznaczamy jako „HP · brak powiązań biletowych” tylko po otrzymaniu poprawnej odpowiedzi dla konkretnego rekordu. Dla oferty bez dostawcy pokazujemy „nie przypisano”. Błąd, brak uprawnienia, brak rekordu lub brak danych nie oznaczają HP/HT — pokazujemy „nie ustalono”, a po błędzie całego odczytu również przycisk ponowienia. Nowy, niezapisany formularz nie odpytuje API.

Odczyt jest zbiorczy, po maksymalnie 200 unikalnych ID w partii; nie ma żądania na każdy wiersz. Spóźnione odpowiedzi z innego rekordu/rodzaju są ignorowane. Oznaczenia nie są polami formularza i nie są wysyłane przy zapisie danych partnera, obiektu czy oferty.

Wdrożenie: najpierw **backend 2.0.20.30**, następnie **Helpdesk 1.6.11**. Ta poprawka nie wymaga nowej migracji bazy ani WP. Wersja zawiera również poprzednie zmiany ergonomii importu 1.6.9–1.6.10. Odbiór na TST: sprawdzić rekord HP bez powiązań, istniejący partner/obiekt powiązany z Biledo, ofertę HT, ofertę Biledo, konto o ograniczonym zakresie i błąd odczytu; samo wejście w ekran nie może tworzyć ani publikować rekordów.

Weryfikacja lokalna: 82 testy interfejsu (16 zestawów) przeszły. Nowe komponenty i testy przeszły ESLint; w siedmiu istniejących widokach nie przybyło błędów względem HEAD (pozostają wcześniejsze uwagi formatowania). Zawijanie oznaczeń sprawdzono w Chromium przy szerokości 1440 i 390 px na rzeczywistych współdzielonych komponentach z danymi zastępczymi. Podgląd w nadrzędnym `output/catalog-providers/` jest demonstracją oznaczeń, nie pełnych stron ani wdrożenia TST.


## Przewijanie długich list — Helpdesk 1.6.12

Listy katalogu Biledo (partnerzy, obiekty, wydarzenia, terminy, warianty) i listy pasujących rekordów HP (partnerzy, obiekty, oferty) korzystają ze wspólnego przewijanego obszaru. Jego wysokość nie przekracza 420 px ani 55% wysokości okna. Pasek przewijania pojawia się przy nadmiarze treści; miejsce na pasek jest zarezerwowane, aby szerokość wyników nie zmieniała się przy przewijaniu. Obszar ma nazwę dla czytnika ekranu i można wejść do niego klawiszem Tab, a następnie przewijać klawiaturą. Dotarcie do końca listy nie przenosi automatycznie przewijania na całą stronę.

Wyszukiwarka, status dopasowania, liczba wyników HP, potwierdzenie świadomego utworzenia nowego rekordu, paginacja oraz przyciski zapisu pozostają poza przewijanymi wynikami. Nadal obowiązuje ręczne wskazanie/powiązanie lub utworzenie rekordu i osobna publikacja. Na małym ekranie znacznik „Wybrano” nie łamie się wewnątrz słowa.

Weryfikacja lokalna: 26 testów Biledo i ESLint trzech zmienionych komponentów przeszły. W Chromium na rzeczywistym widoku z zastępczym API sprawdzono 50 partnerów Biledo i 50 wyników HP: oba obszary miały 420 px wysokości zamiast 3754/6624 px pełnej zawartości. Przewinięto klawiaturą do końca i poprawnie wybrano 50. wynik HP. Wyszukiwarka i zapis pozostawały poza obszarem wyników. Przy szerokości 390 px nie było poziomego przepełnienia. Podglądy lokalne są w nadrzędnym `output/biledo-scroll/`; nie jest to odbiór TST.

Do wdrożenia tej poprawki wystarczy Helpdesk 1.6.12 z brancha Biledo. Bez dodatkowej zmiany backendu, migracji i WP. Wcześniejsza poprawka HTTP 403 w backendzie 2.0.20.31 pozostaje oddzielnym wymaganym wdrożeniem, jeśli nie została jeszcze zastosowana.


## Dane źródłowe i brak treści — Helpdesk 1.6.13

W kroku „Obiekt” pokazujemy adres i informację o opisie zwrócone przez Biledo, także po odczytaniu zapisanego powiązania. Puste pola są opisane jako brak danych u dostawcy. Przy utworzeniu nowego obiektu dostępny adres i opis pobiera backend; podpięcie istniejącego rekordu nie nadpisuje jego treści. Krok zapisu oferty wyjaśnia analogicznie dostępność opisu wydarzenia i zachowanie opisu istniejącej oferty.

Dla obu obiektów Muzeum w sandboxie odczyt 30.11.2026 zwrócił pustą miejscowość, adres i opis. Dane trzeba uzupełnić ręcznie w HP lub uzyskać od dostawcy. Ten katalog nie dostarczył telefonu, zdjęć ani godzin otwarcia. Samo powiązanie partnera/obiektu nie publikuje oferty ani nie uruchamia sprzedaży.

Wdrożenie: backend 2.0.20.33 → Helpdesk 1.6.13. Backend dodatkowo poprawia publiczne filtrowanie ofert zewnętrznych, które wcześniej mogły być odrzucane za brak puli HT. Bez nowej migracji i zmiany WP. Szczegóły techniczne są w dokumentacji backendu `docs/2026-11-30-biledo-widocznosc-i-dane-katalogu.md`.

Weryfikacja lokalna: 84 testy Helpdesku i ESLint zmienionych komponentów przeszły. Podgląd rzeczywistych komponentów z zastępczym API w Chromium potwierdził komunikaty dla już powiązanego obiektu i brak opisu oferty; przy 390 px nie było poziomego przepełnienia. Nie jest to weryfikacja wdrożonego TST.

## Terminy i bilety zamiast pul HT dla dostawców zewnętrznych — 1.6.14

W zwykłej edycji oferty zakładka „Terminy i bilety” odczytuje dostawcę z metadanych oferty. Formularz tworzenia/edycji pul HT jest pokazywany tylko dla potwierdzonego `HELLOTICKET`; Biledo i następni dostawcy otrzymują informację o imporcie terminów i wariantów. Dla Biledo jest odnośnik do Integracji i ID bieżącej oferty HP. Operator nadal ręcznie wybiera wariant, ustawia cenę detaliczną, włącza go i zatwierdza publikację.

Ładowanie, błąd, brak dostawcy lub przejście na inną ofertę nie otwiera formularza HT. Retry i komunikat pochodzą z istniejącego komponentu metadanych. Zachowano role edycji HT. Lokalnie przeszło 27 testów tej ścieżki i oznaczeń dostawców oraz ESLint.

Wdrożenie: backend 2.0.20.34 → Helpdesk 1.6.14, bez migracji i WP. Backend lokalnie blokuje tworzenie pul HT dla zewnętrznych ofert i poprawia uprawnienia odziedziczonych metod zadania dostępności HT. Odbiór TST pozostaje do wykonania po wdrożeniu przez użytkownika.

## Import zbiorczy i uzupełnianie — 1.6.15

Nowa zakładka pozwala wybrać/utworzyć partnera HP i zaimportować cały jego katalog, same obiekty albo oferty do powiązanych obiektów. Można wybrać jeden obiekt po nazwie. Najpierw operator zatwierdza obiekty, następnie oferty i warianty; przegląd duplikatów działa w obu etapach. Cały odczyt katalogu uwzględnia kolejne strony. Wydarzenie bez terminów można przypisać ręcznie do obiektu i zapisać jako ofertę roboczą.

Cenę detaliczną proponujemy tylko z sugerowanej ceny Biledo. Brakującą cenę operator uzupełnia lub odznacza wariant. Warianty już zapisane zachowują cenę i ustawienia; nowe pozostają wyłączone. Import nie publikuje ofert, nie zmienia treści istniejących rekordów i nie działa cyklicznie. Wyniki i błędy są pokazywane dla każdej pozycji; ponowienie uzupełnia braki. Po zamknięciu ekranu zapisane dane pozostają, a kolejny podgląd rozpoznaje je przez trwałe identyfikatory.

Wdrożenie: migracja `add_external_offer_catalog_links.sql` → backend 2.0.20.35 → Helpdesk 1.6.15. Bez zmiany WP. Szczegóły i polecenie migracji TST: dokument backendu `docs/2026-11-30-biledo-import-zbiorczy.md`. Testy i podgląd Chromium są lokalne; nie wdrożono ani nie zaimportowano danych do TST.

## Zapisane powiązania na listach Biledo — 1.6.16

Partnerzy, obiekty i wydarzenia pokazują od razu znacznik „Połączone z HP [ID]” albo potwierdzony brak powiązania. Stan jest pobierany z backendu dla strony katalogu i pozostaje widoczny po ponownym wejściu; usunięto oznaczenia zależne wyłącznie od bieżącej sesji. W importach zbiorczych działa ten sam znacznik.

Powiązanie wydarzenia z innym obiektem jest odróżnione od powiązania z wybranym. Cele wymagające sprawdzenia są wyróżnione, a brak metadanych pozostaje nieustalony. Po imporcie odświeżamy bieżącą stronę. Połączone rekordy można nadal wybierać do uzupełnienia; znacznik nie oznacza publikacji ani kompletnego importu.

Wdrożenie: backend 2.0.20.36 → Helpdesk 1.6.16. Bez nowej migracji i WP; obowiązuje wcześniejsza migracja powiązań ofert z 2.0.20.35. Szczegóły w dokumencie backendu `docs/2026-11-30-biledo-oznaczenia-powiazan.md`. Przygotowano lokalnie, bez wdrożenia na TST.
