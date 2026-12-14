# Ponowna wysyłka biletów w Helpdesku od wersji 1.6.23

Wymaga backendu HP od 2.0.20.52 i pełnego dostępu do zakupów w roli ROOT, ADMIN lub HELPDESK_SUPPORT.

1. Na Dashboardzie znajdź „Wyślij email z produktami”.
2. Wpisz numer zamówienia HP, numer transakcji TPay albo ID z kolumny „Zakup klienta HP”. Od backendu 2.0.20.53 możesz też wkleić pełne „ID zamówienia dostawcy” z raportu. Helpdesk 1.6.24 wymienia tę opcję pod polem. Nadal działa dotychczasowy identyfikator zamówienia.
3. Kliknij „Szukaj”. Sprawdź numer zamówienia i bileterię. Na tym etapie klient nie dostaje wiadomości.
4. Kliknij „Wyślij do kupującego” przy wybranym zamówieniu. Jeśli zakup obejmował kilka zamówień, każde ma osobny przycisk. Wyszukanie po ID dostawcy pokazuje tylko wskazane zamówienie.

Jeśli numer wskazuje kilka różnych zakupów, użyj innego numeru. Po niepotwierdzonej wysyłce sprawdź skrzynkę przed kolejną próbą. Aby wysłać kopię na inny adres, użyj „Wyślij na nowy email” w tabeli „Ostatnia sprzedaż”.

## Wdrożenie na TST

### Helpdesk 1.6.24 i backend HP 2.0.20.53

14 grudnia 2026 o 12:31 potwierdziłem przełączenie Helpdesku 1.6.24 na port 8353. Kompilacja `Nxu2hE_LAjdL2imBsEHEM` z katalogu `hp-helpdesk-web_2026-12-14-12-29_1jc1tys6` przeszła kontrolę Dashboardu, Biledo i Partnerów na portach 18353 i 8353. Strony i skrypty zwróciły HTTP 200, a treść JavaScript była zgodna z kompilacją. Kopia 1.6.23 to `hello_poland_client_helpdesk_web_tst__old_20261214_123134`.

Po wdrożeniu backendu 2.0.20.53 użytkownik potwierdził wyszukiwanie po ID zamówienia dostawcy w Helpdesku 1.6.23. W 1.6.24 uzupełniłem podpowiedź w formularzu. Podczas kontroli wdrożenia nie wysyłałem biletów.

### Helpdesk 1.6.23 i backend HP 2.0.20.52

Po przełączeniu 14 grudnia sprawdziłem formularz po zalogowaniu na [Dashboardzie TST](https://t1.helpdesk.hello-poland.pl/). Numer zamówienia 3220 i ID zakupu HP z raportu wskazały to samo zamówienie Biledo. Numer 3218 oraz numer transakcji TPay z maila wskazały to samo zamówienie HelloTicket. Dla anulowanego 3217 formularz pokazał „Brak aktywnych biletów do wysłania” i ukrył przycisk wysyłki. Nie wysłałem poczty.

14 grudnia 2026 o 11:46 potwierdziłem przełączenie Helpdesku 1.6.23 na port 8353. Kompilacja `KasAcdBs389H4A5BmrcLb` z katalogu `hp-helpdesk-web_2026-12-14-11-43_3k4vor_g` przeszła kontrolę Dashboardu, Biledo i Partnerów na 18353 i 8353. Strony i pliki JavaScript zwróciły HTTP 200, a skrypty odpowiadały plikom kompilacji. Kopia 1.6.22 to `hello_poland_client_helpdesk_web_tst__old_20261214_114611`. Kontrola wdrożeniowa nie obejmuje wysyłki maila.

14 grudnia 2026 skrypt 26 zatrzymał się przed budowaniem. Po przełączeniu wersji 1.6.22 Docker zapisał w `Config.Image` identyfikator zamiast tagu. Oba kontenery i tag `hp-helpdesk-web:2025-12-18-19-11` wskazywały na `sha256:3332167b2ff323894012f3970e747d6d9149a3e62415f51fc5283318e10db7e8`. W poprawionych kopiach 26a i 27a porównuję pole `Image` obu kontenerów ze zweryfikowanym ID. Oryginały w archiwum pozostają bez zmian. Najpierw uruchamiam kandydata na porcie 18353, a przed przełączeniem na 8353 wykonuję osobną kontrolę skryptem 27a.
