# Calion Online v0.0.12

[Otwórz grę](https://the-rozu.github.io/Calion-Online/)

Uruchom lokalnie przez `python -m http.server 8000` i otwórz http://localhost:8000/.
GitHub Pages korzysta z katalogu głównego gałęzi dev-mode.

Gra rozpoznaje sesję strony Calion na wspólnym hoście w tej samej przeglądarce.
Postać konta zapisuje się w Supabase. Schemat z schema.sql jest już wdrożony.
Gość korzysta z niezależnego zapisu lokalnego. Po wejściu do miasta można otworzyć kartę postaci,
zwiedzić punkty na mapie i zmienić widoczność etykiet. Zlecenia działają w czasie rzeczywistym. Łowy rozstrzygają walkę automatycznie. Po awansie rozdaj punkty na karcie postaci.

Ranking zawiera tylko postacie z kontem. Trening z trzema rywalami działa także dla gości.
Wybierz postać z rankingu, aby stoczyć pojedynek. Obaj zawodnicy zaczynają z 100 HP.
Pojedynki są asynchroniczne, nie zmieniają zasobów ani punktacji łowów.
Każdy gracz może wyzwać danego rywala raz na dzień według czasu polskiego.
Testy lokalne bez połączenia z bazą uruchom przez `node regression.mjs` (Node 24).
Pięciu rywali [BOT] rozwija się w czasie serwera. Ich pojedynki trafiają do historii gracza i osobnej tabeli calion_bot_duels.
