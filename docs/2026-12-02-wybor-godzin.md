# Wybór godzin w HelpDesku

W formularzu dodawania i edycji puli produktów oraz w godzinach otwarcia obiektu używamy tego samego pola godziny co w panelu Partnera. W Chrome po kliknięciu ikony zegara rozwijają się dwie kolumny do wyboru godziny i minuty. Godzinę można też wpisać z klawiatury.

Pole odczytuje i zapisuje pełne minuty. Godziny puli pozostają przypisane do dotychczasowych dat. Przełącznik „Cały dzień” nadal ukrywa pola godzin i ustawia przedział od 00:00 do 23:59. W podglądzie puli i dla wyłączonego dnia w godzinach otwarcia pola są nieaktywne.

## Sprawdzenie lokalne

- Build i 266 testów Jest zaliczone.
- W Chrome sprawdzono rozwijanie listy, aktualizację godzin puli z zachowaniem 15-minutowego przesunięcia wejścia, tryb „Cały dzień”, podgląd tylko do odczytu i dane zapisu godzin otwarcia.
- Pola godzin mieszczą się w oknie dialogowym przy szerokości ekranu 360 px.

## Wdrożenie

1. **hp-client-helpdesk-web** — wspólny sposób wyboru godziny w pulach produktów i w godzinach otwarcia obiektu.

Zmianę przygotowano na gałęziach `develop` i `codex/biledo-integration`. Wdrożenie pozostaje do wykonania.
