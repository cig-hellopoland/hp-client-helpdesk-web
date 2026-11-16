# Dalsza kontrola formularzy — 1.6.6

Kontrola lokalnego kodu 4.11.2026 po zgłoszeniu problemów z pulami i datami. Zakres: nawigacja tworzenie/edycja, zmiana ID i rodzica, kontroler dat i cykliczności pul, role edycji pul oraz zapis pojedynczej flagi Google w operacji masowej. Nie jest to pełny audyt wszystkich funkcji systemu ani danych na serwerze.

## Ustalenia i poprawki

- Edytory ofert i obiektów nie inicjalizowały ponownie całego stanu przy zmianie ID w tej samej stronie. Dodano klucze rekordów; formularze tworzenia resetują się przy zmianie partnera/obiektu. Strony kategorii i tagów współdzieliły komponent tworzenia/edycji: rozdzielono je i dodano klucze ID, aby stan poprzedniego formularza nie przechodził do kolejnego.
- Pula miesięczna miała wartość `MONTHLY` bez odpowiadającej opcji w głównym wyborze cykliczności. Pula np. co trzy dni wyglądała jak codzienna bez kontrolek interwału. Teraz takie pule otwierają tryb niestandardowy i zachowują rzeczywistą konfigurację.
- Zmiana interwału usuwała `daysOfMonth` z miesięcznej konfiguracji, ponieważ kod porównywał tryb UI zamiast typu powtarzania API. Zachowano dni miesięczne w `MONTHLY`; pola niepasujące do nowego typu są usuwane dopiero przy zmianie tego typu.
- Przesuwanie terminu puli sprowadzało koniec wielodniowej puli do dnia początku, a wejście sprzed kilku dni do jednego dnia wcześniej. Daty przesuwane są teraz o wspólną różnicę dni kalendarzowych, z zachowaniem godzin i odstępów.
- Domyślna godzina końca dla wybranego przyszłego dnia była ograniczana do dzisiejszej daty. Granice odnoszą się teraz do wybranego dnia. Wymagane godziny nie mają akcji wyczyszczenia, a kontroler odrzuca pustą/niepoprawną wartość z pickera.
- Dodawanie i edycja pul były widoczne tylko dla ADMIN i SALESMAN, mimo że backend `TicketPoolDefinitionServiceHelpdeskAPI` dopuszcza także ROOT, HELPDESK_PARTNER_MANAGER i HELPDESK_CONTENT_MANAGER. Ujednolicono widoczność z istniejącym kontraktem. SUPPORT zachowuje odczyt; ograniczenia rekordów i pul promocyjnych pozostają po stronie dotychczasowego API/komponentów.

## Weryfikacja

Nowe testy kontrolera przed poprawkami wykazały pięć niepowodzeń: trzy warianty cykliczności, przyszły dzień i przesunięcie dat. Osobny test odtworzył utratę dni miesiąca przy zmianie interwału. Dodano kontrole cyklu życia formularzy dla ofert, obiektów, kategorii i tagów, sześciu ról edycji pul, wymaganych godzin oraz włączenia/wyłączenia wyłącznie Google przy zachowaniu świeżych statusów, mediów, pul i dat przerwy.

Wynik końcowy: **20 zestawów, 251 testów zaliczonych**. Pełny Jest: `node node_modules/jest/bin/jest.js --runInBand --cacheDirectory ../tmp/helpdesk-regression/jest`. Build serwera i klienta zaliczony przez `node node_modules/next/dist/bin/next build` z `NODE_OPTIONS=--openssl-legacy-provider` dla lokalnego Node 24. `git diff --check` zaliczony. Testy używają lokalnych komponentów i izolowanych odpowiedzi API.

## Wdrożenie

1. **hp-client-helpdesk-web 1.6.6** — reset formularzy, poprawki dat i powtarzania pul oraz zgodność dostępnych operacji z istniejącymi uprawnieniami API. Wersja zawiera także poprawki 1.6.5.

Nie wdrażano na serwer ani nie modyfikowano danych TST/PROD. Backend i baza nie wymagają nowych zmian dla tego wydania. Pozostaje odbiór w działającej przeglądarce: przejście między rekordami, edycją a tworzeniem, ponowne otwarcie puli miesięcznej/co kilka dni, przesunięcie terminu i sprawdzenie zapisanych dat.
