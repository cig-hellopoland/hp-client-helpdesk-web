# Katalog Biledo w Helpdesku

Zakładka **Integracje → Biledo** jest dostępna dla administratorów. Wybierz partnera, aby zobaczyć miejsca i wydarzenia. Po wyborze wydarzenia pojawią się jego terminy. Wybór terminu pokaże warianty i ceny B2B.

Zakładka działa przez API backendu HP i korzysta z tego samego logowania co reszta panelu. Po wyborze wariantu podaj ID istniejącego obiektu HP, sprawdź wyświetloną nazwę obiektu, uzupełnij nazwę oferty i cenę detaliczną w PLN, a następnie zapisz wariant. Numer oferty HP pojawi się po zapisie. Wariant jest zapisany z wyłączoną sprzedażą. Oferta robocza pozostaje nieopublikowana.

Na środowisku testowym najpierw należy udostępnić w backendzie HP endpointy katalogu i skonfigurować konto sandbox Biledo. Następnie można wdrożyć Helpdesk i sprawdzić przebieg od wyboru partnera do cennika na koncie administratora.
