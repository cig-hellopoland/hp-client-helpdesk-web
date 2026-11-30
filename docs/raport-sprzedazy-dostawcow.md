# Sprzedaż Biledo i kolejnych dostawców

Helpdesk 1.6.17, backend 2.0.20.37, branch `codex/biledo-integration`.
Przygotowano i sprawdzono lokalnie; wdrożenie i odbiór na TST pozostają osobnym krokiem.

## Obsługa

1. Otwórz istniejący raport **Ostatnia sprzedaż** na Dashboardzie.
2. Ustaw daty zakupu i opcjonalnie partnera.
3. Wybierz **Biledo** w polu **Dostawca biletów** i **Sandbox** w polu środowiska. Lista dostawców pochodzi ze słownika backendu i obsługuje kolejne systemy.
4. Zaznacz **Tylko zakupy z wydanymi biletami**, aby odrzucić zakupy, dla których nie zapisano wydanych biletów. Zakupy później zwrócone pozostają widoczne.
5. Kliknij **Odśwież**. W tabeli są dodatkowo dostawca, środowisko, identyfikator zamówienia dostawcy i stan realizacji. Tabela przewija się poziomo.
6. W **Kolumny CSV** zaznacz potrzebne pola, następnie kliknij **Pobierz**. Eksport respektuje dostawcę, środowisko, zakres dat/partnera i aktywne filtry kolumn, w tym ID zamówienia dostawcy oraz stan realizacji.

Zapamiętany wcześniej wybór kolumn CSV pozostaje zachowany. Aby otrzymać nowe pola, zaznacz je w oknie wyboru albo użyj „Zaznacz wszystkie”. Błąd odczytu słownika ma własny komunikat i przycisk ponowienia; nie jest pokazywany jako pusta, poprawnie odczytana lista dostawców.

## Interpretacja

Jeden wiersz odpowiada pozycji zamówienia, analogicznie do starego raportu. W CSV są osobne kolumny wartości pozycji HP, oryginalnej kwoty B2B przed zwrotami, liczby wydanych i anulowanych biletów oraz liczby i wartości zakończonych zwrotów płatności. Samo anulowanie biletu u dostawcy nie oznacza zakończenia zwrotu klientowi. Wartość całego zamówienia powtarza się przy jego pozycjach; do analizy pozycji służy osobne pole wartości pozycji. Kwota B2B pochodzi z zapisanej wyceny checkoutu, nie jest rozliczeniem z dostawcą po zwrotach.

Raport obejmuje zakupy zapisane w HP. Bezpośrednie testy wykonane wyłącznie w API Biledo nie są importowane do historii zakupów HP. Pochodzenie wynika z danych zakupu, a nie aktualnej konfiguracji oferty. Kody biletów i QR nie są eksportowane. Brak zapisanego środowiska to „Nie zapisano”, a nie domyślny sandbox/produkcja. Nieznany przyszły stan realizacji wyświetla surową nazwę zamiast znikać.

Dotychczasowe role i zakres partnerów/obiektów pozostają zachowane. Bez zaznaczenia filtra wydanych biletów raport nadal pokazuje dotychczasowe statusy zamówień. Starszy eksport ze Statystyk sprzedaży jest oddzielnym, niezmienionym mechanizmem.

## Kolejność wdrożenia

1. Backend **2.0.20.37** — metadane i filtrowanie sprzedaży dostawców.
2. Helpdesk **1.6.17** — filtry, kolumny tabeli i rozszerzony wybór pól CSV.

Bez nowej migracji SQL i zmian WordPressa. Testy raportu oraz lokalny podgląd przeglądarkowy korzystają z danych przykładowych; nie potwierdzają odbioru na TST.
