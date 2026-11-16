# Zmiana e-maila partnera jednym zapisem

Status na 10.11.2026: poprawka obecnego Helpdesku jest zaimplementowana i sprawdzona lokalnie. Pakowanie oraz wdrożenie wykonuje użytkownik.

## Przyczyna

Przy zmianie e-maila formularz wysyłał dwa żądania. Pierwsze zapisywało dane partnera ze starym e-mailem. Po jego powodzeniu formularz wywoływał `PATCH /partners/{id}/reset`, zmieniający login i generujący nowe hasło. Błąd drugiego żądania wyświetlał stały komunikat „Nie udało się zmienić hasła użytkownika Partnera.”, choć pierwszy zapis mógł już zakończyć się powodzeniem. Nowy zrzut użytkownika pokazuje właśnie ten komunikat; szczegółowa przyczyna błędu resetu na serwerze nie wynika ze zrzutu.

## Poprawka

`PartnerCompanyForm` wysyła docelowy e-mail od razu w zwykłym żądaniu aktualizacji partnera. Backend HP synchronizuje go z loginem HP i danymi HT. Formularz i `PartnersEdit` nie uruchamiają już automatycznego resetu hasła. Pozostawiono niezależne mechanizmy zmiany haseł użytkowników oraz backendowy endpoint resetu.

Zapis zachowuje pełne DTO, język i dotychczasową obsługę powodzenia oraz błędów. Po błędzie użytkownik zachowuje wpisany adres do poprawienia.

## Sprawdzenie

Z katalogu `hp-client-helpdesk-web`:

```powershell
node node_modules/jest/bin/jest.js --runInBand --cacheDirectory=../tmp/helpdesk-funzeum/jest-cache --runTestsByPath views/Market/Partners/components/PartnerCompanyForm/PartnerCompanyForm.test.jsx views/Market/Partners/utils/partnerErrorMessage.test.js redux/partners.test.js
```

Wynik: **3 zestawy, 66 testów, wszystkie poprawne**. Nowe testy renderują formularz i sprawdzają nowy e-mail w pojedynczej aktualizacji, zakończenie bez dawnego resetu, zachowanie danych po błędzie oraz tworzenie partnera. Pozostałe sprawdzają Redux partnerów i komunikaty błędów. Żądania serwera są zastąpione atrapami.

## Kolejność wdrożenia

1. **HP Backend (`hp-client-backend`)** — wcześniejsza poprawka wyboru głównego konta obsługuje historyczną rozbieżność loginu i e-maila oraz zajęty adres. Jeśli została już wdrożona, nie wymaga ponownego wdrażania.
2. **Helpdesk (`hp-client-helpdesk-web`)** — wysyła nowy e-mail w zwykłym zapisie i usuwa automatyczny drugi reset hasła. Należy przebudować i wdrożyć frontend.

Nie potrzeba migracji SQL ani zmian HT i WordPressa. Po wdrożeniu należy odświeżyć panel, otworzyć Funzeum i zapisać właściwe dane. W żądaniach sieciowych powinien być zwykły zapis z docelowym e-mailem, bez następującego po nim `/reset`. Następnie należy potwierdzić zapisany adres i zgodność HP/HT. Rzeczywisty zapis po wdrożeniu pozostaje do sprawdzenia.
