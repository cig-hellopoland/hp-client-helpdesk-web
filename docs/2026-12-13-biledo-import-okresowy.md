# Helpdesk 1.6.22 · import na okres i prowizja partnera

## Prowizja w wersji 1.6.22

Na liście partnerów w wierszu HP 410 pojawiało się `undefined %`. W kodzie HP `ExternalCatalogLinks.createPartner` tworzy nowego partnera bez stawki. W Helpdesku wyświetlam „Nie ustawiono” przy brakującej wartości, „0 %” przy świadomie ustawionym zerze oraz „10 %” dla stawki 10. Ustawione stawki sortuję liczbowo, a brakujące pozostawiam na końcu w obu kierunkach. Można wyszukać „Nie ustawiono”.

W formularzu istniejącego partnera bez stawki pozostawiam puste pole. Przed zapisem formularza wymagana jest jawna stawka zgodnie z dotychczasową walidacją. Domyślna wartość dla partnera tworzonego ręcznie pozostaje bez zmian. Nie zmieniałem danych, naliczania prowizji, warunków sprzedaży Biledo ani ról.

Lokalnie przeszło 86 testów w 17 zestawach. Wersja 1.6.22 zawiera poprawki 1.6.21. Na porcie 18353 sprawdziłem kompilację `c7jx1GO6MrngKXA~0r0VB`. Wśród 252 wierszy nie znalazłem `undefined %`. HP 410 miał „Nie ustawiono”, ostatnią pozycję w obu kierunkach sortowania i puste wymagane pole w edycji. Potwierdziłem osobne wyświetlanie „0 %” i stawki 10 % dla HP 408 i 409.

W historii HP 375 odczytałem podgląd z 17:47 dla okresu od 13 grudnia 2026 do 12 marca 2027. Oferta HP 723 miała 18 dni, 306 wejść i 612 istniejących wariantów. Ostatni dostępny termin przypadał 31 grudnia 2026. Nie ponawiałem importu i nie zapisywałem danych partnera.

## Odbiór po przełączeniu na 8353

13 grudnia 2026 potwierdziłem przełączenie 1.6.22 skryptem 22a. Poprzedni kontener zachowano jako `hello_poland_client_helpdesk_web_tst__old_20261213_191333`. Na publicznym TST ponownie sprawdziłem wszystkie 252 wiersze, prowizje HP 408–410 i sortowanie w obu kierunkach. W historii obiektu HP 375 odczytałem oba zadania. Zapis o 15:47 objął 618 wariantów bez aktywacji. Późniejszy podgląd potwierdził 612 istniejących wariantów po upływie trzech terminów. Nie uruchamiałem kolejnego zadania.

## Wersja 1.6.21

Wersję 1.6.21 przygotowałem dla HP 2.0.20.44. Zostawiłem dotychczasowe uprawnienia. Widok importu odróżnia kolejkę, pobieranie kalendarza, odczyt wejść i przetwarzanie ofert. Historię aktualizuję podczas odpytywania. Pasek pokazuje postęp odczytu wejść, a końcowy wynik liczbę dodanych wariantów.

W ręcznej edycji wczytanego wariantu pokazuję numer oferty HP, taryfę i termin według czasu polskiego. Ustawienia i podsumowanie odpowiadają wybranemu biletowi. Nie przypisuję ręcznie wczytanej oferty do wydarzenia z wcześniejszego kroku. Po powrocie do kroku 3 można kontynuować pierwotny wybór. W teście sprawdzam także adres zapisu dla konkretnego ticketRef oraz zachowanie ceny niezapisanego szkicu.

## Odbiór kandydata 1.6.21 na TST 13 grudnia

Sprawdziłem kandydata na porcie 18353 z HP 2.0.20.44. Operator potwierdził kompilację `QZJVssY0jF8t6XDAGF3yJ`. Uruchomiłem sam podgląd od 13 grudnia do 12 marca włącznie dla HP 375. Zadanie przeszło z kolejki do przetwarzania. Widziałem m.in. 34, 147 i 298 z 306 sprawdzonych wejść oraz zmieniający się czas aktualizacji. Wynik pojawił się po około 1 min 50 s. W historii udało mi się odczytać poprzednie zadanie i wrócić do nowego podglądu z wynikiem 612 istniejących wariantów. Nie ponawiałem wcześniejszego zapisu.

W kroku 3 wybrałem bilet normalny na 14 grudnia o 09:00. W kroku 4 wczytałem zapisany bilet ulgowy na 15 grudnia o 11:00. Edytor i podsumowanie pokazały ten sam termin, taryfę i ofertę HP 723. Wariant był wyłączony, oferta nieopublikowana. Po kliknięciu „Wstecz” kreator przywrócił pierwotny wybór. Nie zapisywałem zmian w edytorze.

## Funkcje z wydania 1.6.20

Dodałem zakładkę **Integracje → Biledo → Import na okres** oraz skrót przy obiektach oznaczonych Biledo. Korzystam z istniejących ról ADMIN i ROOT. Przygotowałem tę wersję dla backendu HP 2.0.20.43 po migracji importu.

1. Wybieram partnera i obiekt z listy powiązanych obiektów w bieżącym środowisku. Jeśli po odtworzeniu bazy nie ma powiązań, korzystam z dotychczasowej zakładki Import ofert. Sprawdzam istniejące rekordy HP przed utworzeniem nowego.
2. Przygotowuję podgląd. Sprawdzam ostatni termin w Biledo, liczbę dni, wejść i wariantów. Bez utraty zadania mogę zamknąć kartę i wrócić przez historię. Ceny wpisane przed wysłaniem formularza pozostają lokalne.
3. Dla każdej nowej grupy podaję detaliczną cenę HP w złotych. Jeśli jest dodatnia sugestia, mogę ją przyjąć lub zmienić. Przy powtarzaniu zatwierdzam też ceny dla przyszłych dopisań. Mogę wykluczyć dni. Braki cen w jednej ofercie nie blokują pozostałych. Przy konflikcie sprawdzam podobne rekordy. Do powiązania istniejącej oferty służy import ręczny.
4. Wybieram **Zapisz gotowe oferty**. Nowe oferty pozostają robocze, a warianty wyłączone. Zaznaczenie harmonogramu włącza codzienne uzupełnianie wybranych wydarzeń. Nowe wydarzenie lub nowy cennik wymaga kolejnej decyzji. Przed zastąpieniem harmonogramu wyłączam poprzedni.
5. Sprawdzam wyjątki. Funkcja **Ponów odczyt i uzupełnij braki** wykorzystuje wcześniejsze zatwierdzenie. Przy zmianie powiązania lub potrzebie zmiany zatwierdzonych reguł przygotowuję nowy podgląd. Zmienione, wcześniej istniejące warianty sprawdzam ręcznie.
6. Wybieram **Włącz zapisane warianty**. Dla opublikowanych ofert wpłynie to na sprzedaż po synchronizacji. Osobno mogę zgodzić się na aktywowanie kolejnych terminów w harmonogramie. Nową ofertę publikuję po potwierdzeniu jej ID. Przed publikacją uzupełniam dane oferty i sprawdzam widoczność obiektu HP.

Przy budowaniu dla TST używam właściwego pliku CONFIG_PATH zarówno podczas budowania, jak i uruchamiania. Lokalna kompilacja sprawdzająca korzystała z develop.config.js.
