# React Web App Changelog

## Unreleased

* 1.6.36 – Dodałem [logo obiektu i podgląd w karuzeli bonów](docs/2026-12-22-logo-obiektu.md). Kliknięcie miniatury otwiera multimedia bez zamykania szkicu.

* 1.6.34 – Dodałem podgląd warunków sprzedaży, edycję i usuwanie szkiców oraz [wybór i porządkowanie atrakcji](docs/2026-12-19-wspolny-helpdesk-bony.md).

* 1.6.33 – Ujednoliciłem nazwę sekcji „Bonem zapłacisz za bilety na przykład do:” w [konfiguracji bonów](docs/2026-12-19-wspolny-helpdesk-bony.md) i na stronie zakupu.

* 1.6.32 – Dodałem [wybór atrakcji na stronie bonów](docs/2026-12-19-wspolny-helpdesk-bony.md) po nazwie lub miejscowości, strzałki do ustawienia kolejności i listę nazw przed publikacją.

* 1.6.31 – Wyrównałem „Pobierz z podziałem płatności” z pozostałymi przyciskami w [Statystykach sprzedaży na Dashboardzie](docs/2026-12-20-ostatnia-sprzedaz.md).

* 1.6.30 – Umieściłem [Ostatnią sprzedaż](docs/2026-12-20-ostatnia-sprzedaz.md) we własnym panelu. Przeniosłem „Wybierz kolumny” obok liczby pozycji nad tabelą. Przyciski eksportu to „Pobierz CSV” i „Kolumny CSV”.

* 1.6.29 – Usunąłem konflikt stylów na [Dashboardzie](docs/2026-12-20-ostatnia-sprzedaz.md). Rozdzieliłem statystyki, wyszukiwanie zamówień i promowane oferty. Szczegóły zamówienia rozwijam kliknięciem całej komórki z numerem i datą.

* 1.6.28 – Dodałem wybór kolumn w [Ostatniej sprzedaży](docs/2026-12-20-ostatnia-sprzedaz.md). Przeglądarka zapamiętuje widok niezależnie od eksportu CSV. Po ukryciu kolumny Akcje można ponowić wysyłkę w szczegółach zamówienia.

* 1.6.27 – Skróciłem [Ostatnią sprzedaż](docs/2026-12-20-ostatnia-sprzedaz.md) do sześciu kolumn. Zgrupowałem bilety według zamówienia, dodałem rozwijane szczegóły, filtry i podział na strony. Uwzględniłem zwroty bonów w podsumowaniu.

* 1.6.26 – Przygotowałem obsługę bonów, konfigurację, zwroty, sześć raportów i CSV, podział płatności na Dashboardzie oraz przełącznik Biledo. [Instrukcja](docs/2026-12-19-wspolny-helpdesk-bony.md).
* 1.6.25 – Zachowałem obsługę kampanii darmowych biletów.

* 1.6.24 — W formularzu wysyłki biletów dodałem do podpowiedzi „ID zamówienia dostawcy” zgodnie z nazwą kolumny w raporcie. Wyszukiwanie tego numeru wymaga HP 2.0.20.53.

* 1.6.23 — W formularzu „Wyślij email z produktami” dodałem wyszukiwanie po numerze zamówienia, numerze TPay lub ID zakupu HP i osobną wysyłkę wybranych zamówień do kupującego. Wymaga HP 2.0.20.52.

* Show refund email status and send time, require an explicit operator decision before retrying uncertain delivery, and expose manual refresh alongside the ten-minute backend refund schedule. Requires the HP refund delivery migration and backend update.

* Add existing HP record suggestions before Biledo imports, explicit creation after duplicate review and disabled selection of incompatible owners or ticket suppliers.

* Add operator selection of Biledo place groups and sandbox ticket refunds with payment reconciliation; importing a variant never enables or publishes it automatically.

* Keep the sidebar at 240 px and resolve Material UI imports to one installation so menu items keep their spacing on the partner creation page.
* Keep Material UI styles consistent between server rendering and the browser so offer switches render correctly after a direct page load. Fix the coordinate input pattern in offer and attraction forms.
* Save partner email changes through the regular partner update API, which synchronizes HP and HT; remove the automatic second request that reset the partner password and could fail after company data had already been saved.

## 1.6.22 — 2026-12-13

* Show “Nie ustawiono” for a missing partner commission, keep explicit zero visible and put missing rates last in both sort directions. Leave the commission field blank when editing a partner without a rate.

## 1.6.21 — 2026-12-13

* Show checked entry count, last update and current phase in Biledo period import history.
* Display the loaded ticket's actual tariff, Warsaw date, publication status and HP offer ID during manual edits. Keep the original wizard selection when returning to the previous step.

## 1.6.20 — 2026-12-13

* Dodałem import na okres z poziomu obiektu i Integracji Biledo, zatwierdzanie cen, kontrolę powtórzeń i aktywację wariantów.

## 1.6.19 — 2026-12-09

* Count customer purchases separately from supplier orders and ticket lines. Display purchase value, recorded payment and payment state with explicit historical/scoped unknowns; show totals for the current filters without multiplying a shared payment.
* Export purchase/payment totals once per purchase and supplier order value once per order, after filtering. Preserve existing CSV column preferences and provider/refund fields. Requires backend 2.0.20.41 and the existing shared purchase migration; see `docs/2026-12-09-raporty-wspolnego-zakupu.md`.

## 1.6.18 — 2026-12-08

* Show one HP purchase and payment with per-supplier fulfilment and links to existing ticket/refund tools. Reconcile only committed child states after operator review, without another reservation, charge or settlement.
* Add the shared purchase reference to sales rows, filters and CSV. The backend exposes aggregate references only to root/admin/helpdesk_support. Requires backend 2.0.20.40 and the shared purchase migration.

## 1.6.17 — 2026-11-30

* Extend the existing recent sales report with dictionary-based provider selection, supplier environment and issued-ticket purchase filters. Display supplier name, environment, order reference and fulfillment state; support future providers without a separate Biledo report.
* Extend selectable CSV columns with retail line value, original B2B total, issued/cancelled counts and completed customer refunds. Keep saved column choices and existing report filters; require backend 2.0.20.37. No new migration or WordPress changes.

## 1.6.16 — 2026-11-30

* Show saved HP binding badges on Biledo partner, venue and event lists before selection, including bulk import. Display HP IDs, distinguish another venue and mappings requiring review, and refresh the current page after imports. No session-only guessing or name-based matching.
* Missing metadata stays unknown. Linked records remain selectable for supplements; a binding does not imply publication or a complete import. Requires backend 2.0.20.36 and the existing 2.0.20.35 offer links migration.

## 1.6.15 — 2026-11-30

* Add operator-controlled bulk import of a partner's venues/offers and later catalog supplements, with paginated preview, duplicate review, existing HP selection, per-row outcomes and retries. Events without terms can be assigned to a venue and saved as drafts.
* Propose only Biledo's suggested retail price; missing prices require manual entry. Existing variants keep prices and enabled state; new variants stay disabled and publication is separate. Requires backend 2.0.20.35 and the external offer catalog links migration.

## 1.6.14 — 2026-11-30

* Rename the offer tab to “Terminy i bilety” and open the HelloTicket pool editor only after confirming the offer's supplier. External providers receive import guidance; Biledo has a link to its integration. Missing or failed metadata never enables the HT form.
* Requires backend 2.0.20.34 for server-side rejection of external offers in HT pool creation and explicit permissions on inherited service methods used by the availability timer.

## 1.6.13 — 2026-11-30

* Show available supplier address/description and explain missing Biledo data in venue matching, including already linked venues; explain event description import in the draft step. Existing HP content remains preserved.
* Requires backend 2.0.20.33 for description import and corrected external offer visibility on the public portal.

## 1.6.12 — 2026-11-30

* Constrain Biledo selection lists and HP matching results to an internally scrollable area, with a responsive height limit and keyboard scrolling. Keep search, result count, duplicate acknowledgement and save controls outside the scrolling results.
* Keep the selected-row marker on one line on narrow screens.

## 1.6.11 — 2026-11-30

* Show linked ticket systems on regular partner and venue lists/details, and the ticket supplier on offer lists/details, including offers inside a venue. Use dictionary names and environments for any provider.
* Load metadata in batches, preserve Helpdesk access scope and distinguish a failed/missing response from confirmed absence of links. Requires HP backend 2.0.20.30; no new database migration or WordPress change.

## 1.6.10 — 2026-11-30

* Distinguish saved Biledo links from similar HP records for partners, venues and offers; show confirmed links on catalog lists during the session and recheck them on selection.
* Explain reuse of existing HP records and distinguish creation of a draft offer from adding or reusing its ticket variant. Keep incompatible records blocked and publication explicit.

## 1.6.9 — 2026-11-30

* Guide Biledo imports through partner, venue, event/term/ticket and save/publication steps; keep a selection summary and separate order/refund handling into its own tab.
* Require an HP partner link before venue matching, hide manual IDs under advanced controls, explain missing terms and preserve draft fields when navigating. Import and publication remain separate operator actions.

## 1.6.8 — 2026-11-20

* Use Warsaw time for promotion dates in the form, list and details, including daylight saving time changes. Requires HP backend 2.0.20.28.

## 1.6.7 — 2026-11-13

* Keep the header above the sidebar and size the content to the space beside the menu.
* Disable Google export from the offer list using the dedicated endpoint in HP backend 2.0.20.27.

## 1.6.6 — 2026-11-04

* Reset offer/attraction editors when record or parent changes; isolate category/tag create and edit pages to prevent leaking form state between routes.
* Restore custom recurrence controls for monthly and multi-interval pools; preserve monthly days when changing the interval.
* Preserve pool duration and entry-date offsets when moving the pool date; initialize default times on the selected day and prevent clearing required times into invalid dates.
* Match pool-edit controls to existing API roles (including ROOT and partner/content managers; SUPPORT remains read-only).

## 1.6.5 — 2026-11-04

* Isolate offer create/edit page wrappers so client navigation cannot overwrite `getInitialProps` and lose the edited offer ID (which hides pool tabs).
* Allow pool dates to recover from empty/invalid values without copying invalid hours; do not report an empty date as below the minimum. Keep recurrence end mode consistent and retain its date when switching to custom recurrence.
* Add regression coverage for both page load orders, date recovery, time preservation and recurrence toggling.

## 1.6.4 — 2026-11-03

* Add bulk flag changes to partner, attraction and offer lists, including embedded partner attractions: select individual rows or all filtered results, set each flag to on/off/unchanged and review the selected IDs before applying.
* Support partner blocking, attraction/offer publication, blocking and seasonal closure, plus offer Google export. Preserve each record's seasonal dates and unrelated content using a fresh default-language DTO.
* Process updates sequentially with progress, stop control and partial-result reporting; retain failed/unprocessed selections, clear selections when filters change, respect existing roles and prevent duplicate submission.

## 1.6.3 — 2026-11-02

* Align all four offer switches in one row on desktop (`md=3`), two per row on tablets (`sm=6`) and one per row on phones. Keep seasonal dates below the switches and preserve the attraction form's existing layout.

## 1.6.2 — 2026-11-02

* Add the "Eksport do Google" (E2G) switch to offer settings in the default language, disabled by default, with persistence through the HP API and regression tests. Requires the HP database migration and backend 2.0.20.25 with DTO 1.3.20; no HT deployment is needed.

* Add a "Sezonowo nieczynne" switch and optional inclusive date range to attraction and offer forms in the default language; validate dates and explain that the notice does not block ticket purchases.
* Refresh assigned categories and tags after Formik finishes updating the offer form state, so additions and removals appear immediately.
* Add regression tests for seasonal closure fields, date validation and category/tag updates.

* Add the full order value after discounts to the sales table and CSV, with amount filters and a note about repeated totals for the same order.

* Add ticket name and quantity to the "Ostatnia sprzedaż" table, column filters and CSV export.

* Shorten the promoted-offer add button to "Dodaj ofertę" and show "Spróbuj ponownie" only after a list-loading failure instead of a permanent refresh button.
* Separate promoted-offer addition from drag-and-drop ordering, matching category ordering; append new offers and disable adding at eight, re-enabling it after removal.
* Load the authoritative promoted list separately from available offers, prevent duplicate submissions, and preserve the list and dialog when a save fails.
* Increase the "Ostatnia sprzedaż" table viewport from 360px to 600px to show approximately eight standard-height rows before scrolling.
* Support up to eight promoted offers without manually entering position numbers.
* Sort tag and category choices and assigned items alphabetically using Polish collation; also sort tag choices in promotions.
* Discourage saved-login autofill in the partner usher form and add a show/hide password button that resets when the dialog closes.
* Add a CSV column chooser with browser-saved preferences and keep exports in report column order; require at least one selected column.
* Use exact booking IDs, inclusive event date and price ranges, and the existing purchase date controls in sales filters; validate ranges and apply them to CSV exports.
* Reduce sales column filter text to 12px and keep column widths stable when filtering, including empty results.
* Add a separate refresh button, combined column filters (also applied to CSV), and a bordered footer with row counts to the "Ostatnia sprzedaż" report.
* Improve the user editor layout by grouping technical access and hiding irrelevant scope fields for global roles.
* Add CSV download for the "Ostatnia sprzedaż" report and show its loading state.
* Show readable Polish validation and API error messages when saving a partner.

## 1.0.6
* Replace `enzyme` with `react-testing-library` [#40](https://git.fream.pl/fream/web/react-web-app/merge_requests/40)
* Update `jest` [#40](https://git.fream.pl/fream/web/react-web-app/merge_requests/40)

## 1.0.5
* Update `next` to 7.0.2, which [fixes XSS vulnerability](https://github.com/zeit/next.js/releases/tag/7.0.2) [#38](https://git.fream.pl/fream/web/react-web-app/merge_requests/38)
* Update `@material-ui/core` to 3.2.2 [#39](https://git.fream.pl/fream/web/react-web-app/merge_requests/39)

## 1.0.4
* Update `movies` duck to export logic as object map instead of array [#36](https://git.fream.pl/fream/web/react-web-app/merge_requests/36)
* Use `parseReduxLogic` util function to convert logic maps into single array [#36](https://git.fream.pl/fream/web/react-web-app/merge_requests/36)

## 1.0.3
* Add `postinstall` script with NPM packages audit [#34](https://git.fream.pl/fream/web/react-web-app/merge_requests/34)

## 1.0.2
* Allow to set server host in runtime config [#32](https://git.fream.pl/fream/web/react-web-app/merge_requests/32)

## 1.0.1

* Update pages layout [#26](https://git.fream.pl/fream/web/react-web-app/merge_requests/26)
* Move `title` tag from `_document` to `_app` to allow dynamic title [#27](https://git.fream.pl/fream/web/react-web-app/merge_requests/27)
* Remove `view` duck [#28](https://git.fream.pl/fream/web/react-web-app/merge_requests/28)
* Remove `profile` duck [#29](https://git.fream.pl/fream/web/react-web-app/merge_requests/29)
* Update `next` to 7.0.1 [#30](https://git.fream.pl/fream/web/react-web-app/merge_requests/30)
* Update `@material-ui/core` to 3.1.2 and `@material-ui/docs` to 3.0.0-alpha.6 [#31](https://git.fream.pl/fream/web/react-web-app/merge_requests/31)

## 1.0.0

First version of React Web App
