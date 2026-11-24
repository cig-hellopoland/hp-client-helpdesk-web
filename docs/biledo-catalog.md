# Katalog Biledo w Helpdesku

Zakładka **Integracje → Biledo** jest dostępna dla administratorów. Wybierz partnera, aby zobaczyć miejsca i wydarzenia. Po wyborze wydarzenia pojawią się jego terminy. Wybór terminu pokaże warianty i ceny B2B.

Zakładka działa przez API backendu HP i korzysta z tego samego logowania co reszta panelu. Po wyborze wariantu podaj ID istniejącego obiektu HP, sprawdź wyświetloną nazwę obiektu, uzupełnij nazwę oferty i cenę detaliczną w PLN, a następnie zapisz wariant. Numer oferty HP pojawi się po zapisie. Wariant jest zapisany z wyłączoną sprzedażą. Oferta robocza pozostaje nieopublikowana.

W formularzu instytucji lub miejsca podaj numer istniejącego rekordu HP albo utwórz rekord z katalogu Biledo. Nowy partner wymaga adresu e-mail. Obiekt należy do partnera przypisanego do instytucji. Po zapisaniu wariantu lub wczytaniu wariantów z istniejącej oferty możesz zmienić cenę, włączyć sprzedaż i sprawdzić wynik synchronizacji. Publikację zmieniasz osobno. Panel zamówień pokazuje stan rezerwacji, wpłaty i dostarczenia. Kopię biletu wysyła na adres kupującego.

Na środowisku testowym najpierw należy udostępnić w backendzie HP endpointy katalogu i skonfigurować konto sandbox Biledo. Następnie można wdrożyć Helpdesk i sprawdzić przebieg od wyboru partnera do cennika na koncie administratora.

Panel zamówienia pokazuje również środowisko oraz powód weryfikacji. Dla opłaconego zamówienia w stanie weryfikacji można zlecić sprawdzenie u dostawcy i odzyskanie biletów. HP wyda je po potwierdzeniu opłacenia istniejącego zakupu przez dostawcę. Przypadki chargebacku, rozbieżności kwot i nieznanej przyczyny wymagają ręcznego wyjaśnienia. Wynik operacji odświeża panel.
