# Helpdesk Web — dokumentacja techniczna

Stan lokalnego kodu: **31.10.2026**. [Referencja frontendu](frontend-reference.md) zawiera skrypty npm, zależności, strony, jawne przepisania Express i wykaz testów. [Praca lokalna](development.md) opisuje polecenia i diagnostykę.

## Architektura wykonania

### Menu przy tworzeniu partnera (12.11.2026)

Przy bezpośrednim otwarciu formularza tworzenia partnera druga kopia stylów Material UI zerowała odstępy pozycji w menu. Panel miał ustawione minimum 240 px i w lokalnym odtworzeniu rozszerzał się do ok. 833 px, zasłaniając formularz. Webpack w `next.config.js` kieruje importy pakietu Material UI i jego komponentów do tej samej instalacji. Panel menu i jego kontener w `MenuDrawer` mają stałą szerokość 240 px.

Na lokalnej kompilacji produkcyjnej w Chrome sprawdzono szerokość menu, odstępy pozycji i położenie formularza przy 1280 i 2346 px. Przełączniki oferty sprawdzono ponownie przy 390, 800 i 1296 px, wraz z odsłanianiem dat sezonowości. Build i 254 testy Jest przeszły. Do wdrożenia jest `hp-client-helpdesk-web`.

### Przełączniki w edycji oferty (12.11.2026)

Po bezpośrednim otwarciu edycji oferty HTML zachowywał numeryczne klasy JSS z serwera. Przeglądarka przypisywała część tych samych nazw innym regułom, przez co przełączniki pokazywały zwykłe checkboxy, a etykiety układały się w kolumnie. Generator w `src/getPageContext.js` używa teraz stałych nazw opartych na nazwie komponentu i reguły Material UI. W formularzach ofert i obiektów zapisano myślnik jako `\-` we wzorcu pól szerokości i długości geograficznej, zgodnie ze składnią HTML `pattern`.

W lokalnej kompilacji produkcyjnej sprawdzono w Chrome bezpośrednie wejście do edycji z testowymi odpowiedziami API, układ przełączników przy 1296, 800 i 390 px, włączanie i wyłączanie pól dat sezonowości oraz powrót z zakładki „Kategorie”. Przeglądarka przyjęła dodatnią i ujemną współrzędną bez błędu składni wzorca. Build Next.js oraz 254 testy Jest zakończyły się poprawnie.

Do wdrożenia wystarczy przebudować i wdrożyć `hp-client-helpdesk-web`. Odbiór na serwerze obejmuje bezpośrednie otwarcie edycji istniejącej oferty i sprawdzenie czterech przełączników po załadowaniu strony.

### Dalsza kontrola formularzy — HelpDesk 1.6.6 (4.11.2026)

Uzupełniono reset formularzy przy zmianie rekordu, obsługę cykliczności i przesuwania dat pul oraz zgodność przycisków pul z uprawnieniami backendu. [Zakres i wyniki kontroli](2026-11-04-dalsza-kontrola-formularzy.md).

### Edycja ofert i daty pul — HelpDesk 1.6.5 (4.11.2026)

Usunięto współdzielenie `getInitialProps` stron tworzenia i edycji oferty, które zależnie od kolejności nawigacji gubiło ID i zakładki edycji. Poprawiono obsługę pustych/niepoprawnych dat puli oraz zgodność wyboru końca powtarzania z datą. [Diagnoza i testy regresji](2026-11-04-regresja-oferty-pule-daty.md).

### Operacje masowe — HelpDesk 1.6.4 (3.11.2026)

Listy partnerów, obiektów (również w karcie partnera) i ofert mają zaznaczanie wierszy oraz wspólny formularz zmiany flag. Zaznaczenie całej listy obejmuje wyniki aktualnego filtra; zmiana filtrów czyści zaznaczenie. Każda flaga ma wybór „Bez zmian / Włącz / Wyłącz”. Zapis korzysta z istniejącego API i ról. Szczegóły, ograniczenia i odbiór: [operacje masowe](2026-11-03-operacje-masowe-flagi.md).

### E2G — HelpDesk 1.6.2 (2.11.2026)

Aktualizacja **1.6.3 (2.11.2026)**: cztery przełączniki oferty mają po 3 z 12 kolumn od breakpointu `md` (960 px), dzięki czemu mieszczą się w jednym wierszu. Na `sm` zajmują po 6 kolumn (dwa w wierszu), na `xs` po 12. `SeasonalClosureFields` przyjmuje `switchGridProps` wyłącznie dla szerokości swojego przełącznika; domyślne `md=4, sm=4` zachowują układ formularza obiektu. Daty sezonowości pozostają poniżej przełączników. Wdrożenie tej korekty wymaga tylko HelpDesku 1.6.3, bez kolejnej migracji i zmiany backendu.

[SightEventForm](../views/Market/SightEvents/components/SightEventForm/SightEventForm.jsx) zawiera przełącznik „Eksport do Google” obok pozostałych ustawień oferty. Formik inicjalizuje `googleExportEnabled` jako `false`, odczytuje zapisane `true` z API i wysyła aktualną wartość przy zapisie formularza. Przełącznik jest widoczny tylko w języku domyślnym, a ustawienie wspólne dla tłumaczeń.

Flaga informacyjna E2G wyznacza zakres procesu eksportu; nie wysyła oferty do Google i nie zmienia sprzedaży. Wymaga migracji `sightevent.google_export_enabled` w bazie HP i backendu `2.0.20.25` z DTO `1.3.20`. Flaga pozostaje w HP, bez wdrażania HT. Kolejność: baza HP → DTO (budowanie backendu) → backend → HelpDesk.

Testy `SightEventForm.test.jsx` sprawdzają domyślne wyłączenie, utworzenie z `true`, odczyt zapisu, wyłączenie z `false` i ukrycie w tłumaczeniu. Razem z `SeasonalClosureFields.test.jsx`: 5 testów zaliczonych 2.11.2026; nie potwierdza to wdrożenia ani odbioru w przeglądarce.

### Przepływ aplikacji

```mermaid
flowchart LR
    HTTP[HTTP] --> EXPRESS[server/server.js: Express]
    EXPRESS --> NEXT[Next.js 7 / pages]
    NEXT --> VIEW[views / components]
    VIEW --> REDUX[Redux / redux-logic]
    REDUX --> AXIOS[services/httpClient]
    AXIOS --> API[API HP / reverse proxy]
```

Proces uruchamia własny serwer Node, a nie samo standardowe `next start`. `NODE_ENV` wybiera tryb Next.js; serwer rejestruje nagłówki, opcjonalne proxy developerskie i trasy z `server/routes.js`, a na końcu catch-all Next.js.

Pliki `pages` są wejściami routingu. Widoki są w `views`, komponenty współdzielone w `components`. `pages/_app.jsx` inicjalizuje Provider Redux, JSS/Material-UI i obsługę przejść Routera. To projekt ze starszym Pages Routerem; dokumentacja nie zakłada App Routera ani API nowych wersji Next.js.

## Stan, HTTP i autoryzacja

[services/redux/store.js](../services/redux/store.js) buduje store z reducerów i middleware `redux-logic`, odtwarza utrwalany stan, tworzy klienta Axios i przekazuje go jako zależność logiki. [services/redux/logic.js](../services/redux/logic.js) składa lokalne moduły i logikę importowaną z `@hello-poland/commons`.

[httpClient.js](../services/httpClient/httpClient.js) tworzy instancję Axios, nakłada konfigurację publiczną i rejestruje interceptory. [requestInterceptors.js](../services/httpClient/requestInterceptors.js) pobiera credentials ze stanu profilu. Obsługę błędów i odświeżenia należy sprawdzać także w `responseInterceptors.js` oraz pakiecie `@fream/axios-commons`.

Kod z pakietu commons jest zależnością, nie lokalnym plikiem `redux`. Przy analizie przepływu trzeba sprawdzić wersję z lockfile i implementację dostępnej zależności. Sama nazwa importu nie dowodzi konkretnego URL lub payloadu.

## Konfiguracja procesu i bundla

| Element | Rzeczywiste źródło |
| --- | --- |
| Plik konfiguracji | `CONFIG_PATH` lub `./config/develop.config.js` w `next.config.js` |
| Konfiguracja serwera | `config.server` → `serverRuntimeConfig` |
| Konfiguracja klienta | `config.public` → `publicRuntimeConfig`; dostępna przeglądarce |
| Host | `server.host`, potem `NODE_HOST`, potem `127.0.0.1` |
| Port | `NODE_PORT`, domyślnie 3000 |
| Tryb produkcyjny | `NODE_ENV=production` |
| Proxy w kodzie Node | Montowane wyłącznie poza production; `/api` → `server.apiURL`, z usunięciem prefiksu |

`CONFIG_PATH` powinien być bezwzględny, ponieważ konfigurację ładują moduły z różnych katalogów. Plik jest odczytywany przez `require`; podmiana go nie odświeża działającego procesu. Konfigurację trzeba uwzględnić przy buildzie i starcie, a wynikowy adres API sprawdzić w przeglądarce.

Sekcja `public` nie jest miejscem na sekrety. Produkcyjny routing `/api` wymaga reverse proxy lub bezpośredniego URL skonfigurowanego w kliencie; nie zapewnia go middleware development.

## Narzędzia i artefakty

Manifest deklaruje React 16, Next 7 i Material-UI 3; pełny wykaz znajduje się w referencji. `engines` wskazuje Node `^10`, a `Dockerfile.release` domyślnie Node 14. Te deklaracje nie są uzgodnionym, aktualnie przetestowanym środowiskiem — przy odtwarzaniu buildu trzeba ustalić właściwy wariant.

Build Next.js zapisuje `.next`. Uruchomienie produkcyjne wymaga pasującego kodu, zależności i bundla; samo udane uruchomienie Node nie potwierdza świeżości UI. W projekcie są różne Dockerfile, więc tag obrazu i sposób przygotowania źródeł należy ustalić dla konkretnego procesu wydania.

`jsdoc.json` i skrypty `jsdoc` / `jsdoc2md` dotyczą referencji komentarzy JS. Nie zastępują opisu architektury ani kontraktu backendu. Nie uruchamiano ich w tej pracy.

## Testy i sposób zmiany

Jest korzysta z `jest.config.js` i `jest.setup.js`; Babel konfiguruje transformację kodu. Z katalogu modułu, z przygotowanymi zależnościami:

```sh
npm test -- --runInBand
npm run lint
npm run build
```

Dobieramy testy do zmienionego modułu i sprawdzamy, czy przypadek dotyczy komponentu, Redux, kontraktu HTTP czy rzeczywistego środowiska przeglądarki. Atrapa `httpClient` nie weryfikuje autoryzacji backendu, sesji serwera ani trasy proxy.

Przed zmianą współdzielonego formularza sprawdzamy wszystkie jego wywołania. Przy zmianie API kontrolujemy serializację, nazwy ID i format błędu. W tej pracy wykonano przegląd kodu i inwentaryzację; nie instalowano zależności ani nie uruchamiano aplikacji i testów panelu.
