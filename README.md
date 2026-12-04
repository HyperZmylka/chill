# Chill

Spokojny komunikator desktopowy (Rust + Tauri) z własną identyfikacją wizualną — miętowo-błękitny akcent, ciemna zieleń i messengerowy układ rozmów. Bez kopiowania cudzych znaków towarowych i grafik.

## Najważniejsze funkcje

- **Własne serwery** — tworzysz serwer, dostajesz kanał `ogólny` i zapraszasz znajomych. Poza własnymi serwerami każde konto automatycznie trafia na oficjalny serwer **Chill** z kanałami `ogólny` i `aktulizacje`.
- **Kanały tekstowe i głosowe** — właściciel serwera tworzy kanały do pisania albo głosowe, a następnie może je usuwać prawym przyciskiem myszy. Serwer może mieć zero kanałów.
- **Kategorie kanałów** — właściciel grupuje kanały w maksymalnie 20 kategoriach, przenosi je między nimi i zwija kategorię jednym kliknięciem. Układ zapisuje się osobno dla każdego serwera.
- **Przypięte wiadomości** — autor wiadomości albo właściciel serwera przypina do 100 wiadomości na kanał. Pinezki przetrwają przycinanie historii, a panel pozwala przejść do każdej z nich.
- **Ankiety** — od 2 do 10 unikalnych odpowiedzi, tryb wielokrotnego wyboru, termin ważności albo ręczne zamknięcie. Wyniki aktualizują się na żywo, a głos można zmienić.
- **Rozmowy głosowe na żywo** — wejście na kanał głosowy od razu łączy mikrofon i słuchawki z pozostałymi osobami w kanale. Wyciszenie mikrofonu i słuchawek oraz mówienie są widoczne na liście obecnych.
- **Udostępnianie ekranu** — w kanale głosowym można pokazać cały ekran albo okno wybranej aplikacji. Podgląd działa na żywo, a w jednym kanale udostępnia ekran jedna osoba naraz.
- **Zaproszenia linkiem** — `chill://adres:port/kod`. Link działa od razu przez internet (tunel Cloudflare), bez przekierowywania portów; w sieci lokalnej nadal można użyć adresu IP hosta.
- **Role** — właściciel i członkowie. Tylko właściciel tworzy i usuwa kanały oraz usuwa serwer.
- **Lista obecnych** — status online/offline i oznaczenie właściciela.
- **Wiadomości prywatne** — rozmowy 1:1 z kontami lokalnymi oraz ze znajomymi dodanymi z serwerów.
- **Znajomi** — kliknij profil innego członka serwera, dodaj go do znajomych i pisz bezpośrednio.
- **Profile z banerem i kolekcją gier** — własny avatar (emoji lub zdjęcie), baner (czarny preset, gotowe wzory, własny gradient/wzór/emoji albo obraz), odznaki, handle, wspólni znajomi i serwery oraz kolekcja do 12 gier z kartą aktualnie uruchomionej gry i akcjami Medal.
- **Personalizacja profilu** — bez Nitro i bez płatności: 6 tabliczek, 7 dekoracji awatara, 7 ramek, 5 stylów nazwy, ulubiona gra, do 5 połączonych kont, lista życzeń do 12 pozycji i automatycznie zapisywane ostatnio grane gry. Profil ma zakładki Tablica, Aktywność i Lista życzeń.
- **Trwała historia** — wiadomości serwera zapisują się u osoby, która go hostuje; DM-y lokalne w `chat-data.json`, a DM-y serwerowe u hosta w `servers.json`.
- **Emoji** — picker z wyszukiwarką i listą ostatnio używanych.
- **Naklejki** — wbudowany zestaw Chill Pack (24 grafiki SVG), kategorie i wyszukiwarka; wybrana naklejka pojawia się bezpośrednio w rozmowie.
- **Wiadomości głosowe** — nagrywanie mikrofonem (do 120 s) w jakości 48 kHz / 64 kb/s, z redukcją szumów i wyrównaniem poziomu; odtwarzanie z pauzą i przewijaniem. Działają w kanałach serwera oraz w DM-ach lokalnych i serwerowych.
- **Pliki i załączniki** — wysyłanie plików do 64 MB z paskiem postępu i możliwością anulowania; obrazy, wideo i audio mają podgląd w rozmowie, a pozostałe pliki przycisk pobierania.
- **GIF-y** — przycisk obok emoji, kategorie i wyszukiwarka; wybrany GIF pojawia się bezpośrednio w rozmowie.
- **Wzmianki `@`** — podpowiedzi członków serwera i znajomych, wstawianie nicku z klawiatury i wyróżnienie w wiadomości.
- **Statusy** — online, zaraz wracam, nie przeszkadzać, niewidoczny.
- **Wykrywanie gier** — automatyczne rozpoznawanie uruchomionej gry i jej prawdziwej ikony z pliku EXE; „Gra w …” na profilu i liście członków.
- **Mini** — zakładka z wyborem **Mini Gierek** (Ostatni Krąg, Pojedynek 1v1) i **Aplikacji** (TikTok, YouTube, Twitch, Instagram, Spotify). Aplikacje otwierają się w tym samym oknie Chill, w miejscu zakładki Mini; strzałka w nagłówku wraca do Mini. Logowanie działa na własne konto i zostaje zapamiętane, a widok jest zamykany po powrocie lub schowaniu Chill do zasobnika.
- **Powiadomienia** — systemowe dymki, przyjemny dwudźwięk przy nowej wiadomości i trzytonowy sygnał przy wzmiance, tryb „tylko wzmianki”, odznaki.
- **Wygląd** — sześć presetów (Chill, Discord, Minimal, Zorza, Zachód słońca, Ocean), motyw Discord, 12 akcentów i własny kolor, kształt interfejsu (miękki, zaokrąglony, kwadratowy), tła (Zorza, Zachód słońca, Ocean, Las, Mono), styl wiadomości (dymki lub płaski jak w Discordzie), skalowanie całego interfejsu (75–150%), rozmiar tekstu, ograniczenie animacji i wysoki kontrast.
- **Język interfejsu** — polski (domyślnie) albo angielski, przełączany w Ustawieniach → Język. Zmiana działa od razu, również w menu tray.
- **Profil w rogu** — awatar, nazwa i przyciski są przypięte do lewego dolnego rogu. Kliknięcie własnego profilu wysuwa kartę z banerem, odznakami, opisem, kolekcją gier i menu: edycja profilu, status, odznaki, konta, kopiowanie ID i wylogowanie.
- **Tray i autostart** — Chill zostaje w zasobniku i może startować z Windows.
- **Aktualizacje** — sprawdzanie GitHub Releases i automatyczne pobranie oraz uruchomienie instalatora, bez pytania o zgodę.

## Nowości (4.22.0)

Wersja 4.22.0 dodaje darmową personalizację profilu w stylu Discorda — bez Nitro, sklepu i blokad:

- **Wygląd profilu** — 6 tabliczek pod nazwą, 7 dekoracji awatara, 7 ramek i 5 stylów nazwy. Wszystko wybiera się w edytorze i od razu widać w podglądzie.
- **Tablica, Aktywność i Lista życzeń** — profil ma trzy zakładki. Na tablicy są opis, ulubiona gra i połączone konta; aktywność pokazuje kolekcję i ostatnio grane gry, a lista życzeń do 12 tytułów.
- **Połączone konta** — do 5 linków (Discord, YouTube, Twitch, Steam, Roblox, Xbox, PlayStation, Spotify, GitHub, TikTok, strona). Linki są sprawdzane po stronie serwera i otwierają się bezpiecznie poza aplikacją.
- **Ulubiona gra i lista życzeń** — własny tytuł i platforma, niezależne od kolekcji gier i automatycznego wykrywania.
- **Ostatnio grane** — serwer zapisuje do 8 ostatnich gier z aktywności, bez duplikatów i bez ręcznego edytowania.
- **Bez zmian w danych** — nowe pola są opcjonalne, więc istniejące konta i serwery wczytują się bez migracji.

## Wydajność (4.21.1)

Wersja 4.21.1 nie zmienia funkcji widocznych w interfejsie — obniża pamięć i poprawia płynność:

- **Lżejsze tło logowania** — zorze nie używają już filtra `blur(70px)`, tylko miękkich gradientów. To była największa pojedyncza pozycja pamięci: proces GPU WebView2 spadł z ok. 183 MB do ok. 93 MB.
- **Nagłówek czatu bez `backdrop-filter`** — prawie kryjący gradient zamiast mieszania warstw przy każdym przewinięciu; wybrane tło aplikacji nadal delikatnie prześwituje.
- **Mini Gierki ładowane leniwie** — `minigames.js` (ponad 120 KB kodu i katalogu) pobiera się dopiero po wejściu w zakładkę Mini, więc zwykły czat startuje lżej.
- **Flagi WebView2** — limit sterty JS (128 MB), wyłączone niepotrzebne usługi w tle, sprawdzanie pisowni i aktualizacje komponentów. Osadzone aplikacje (TikTok, YouTube itd.) dostają te same opcje, więc działają bez błędu WebView2.
- **Pomiar** (Windows 11, build release, świeży profil, ten sam komputer):

| Metryka | 4.21.0 | 4.21.1 |
| --- | ---: | ---: |
| Suma pamięci prywatnej procesów | 383 MB | **255 MB** |
| Suma pamięci roboczej procesów | 638 MB | **485 MB** |
| Start do `/healthz` | ok. 2,1 s | **0,69 s** |
| Procesy WebView2 | 9 | **8** |

W Menedżerze zadań suma kolumny **Pamięć** dla Chill i procesów WebView2 wynosi teraz ok. **190 MB** (prywatny zestaw roboczy). Pomiar obejmuje ekran logowania; po zalogowaniu i otwarciu czatu wartości rosną o kilka–kilkanaście MB, w zależności od liczby wiadomości i mini aplikacji.

## Nowości (4.21.0)

Wersja 4.21.0 łączy aplikację desktopową ze stroną publiczną, żeby wszyscy widzieli się nawzajem:

- **Chill Online** — nowy tryb aplikacji ładuje `https://chill-pl.alwaysdata.net` bezpośrednio, więc konto, serwery i lista obecnych są wspólne z wersją przeglądarkową.
- **Bezpieczne przełączanie** — tryb można zmienić w Ustawieniach → Aplikacja → Połączenie albo z menu tray; aplikacja uruchamia się ponownie.
- **Lokalne dane zostają** — dotychczasowe konta, serwery i historia w `%APPDATA%\Chill` nie są usuwane; istniejące instalacje zachowują tryb lokalny, dopóki użytkownik sam go nie zmieni.
- **Nowe instalacje od razu online** — świeża instalacja bez lokalnych kont startuje w Chill Online i widzi osoby z przeglądarki.
- **Zaproszenia działają w obu trybach** — link `chill://...` jest w trybie online zamieniany na zaproszenie publicznej strony.

## Nowości (4.20.0)

Wersja 4.20.0 uzupełnia serwery o funkcje znane z Discorda, ale z prostszym działaniem i bez zewnętrznych usług:

- **Pinezki** — przypięcie jest widoczne w nagłówku kanału i w panelu przypiętych wiadomości; limit 100 na kanał chroni historię przed rozrostem.
- **Ankiety** — tworzone z okna obok pola wiadomości, z terminem od godziny do tygodnia, wielokrotnym wyborem i zamknięciem przez autora lub właściciela serwera.
- **Kategorie** — zarządzanie z menu serwera i z sidebara; kanały bez kategorii pozostają na górze listy.
- **Spójność** — funkcje działają w aplikacji desktopowej i w wersji przeglądarkowej, a stare dane (`servers.json`) wczytują się bez migracji.

## Wydajność (4.19.0)

Wersja 4.19.0 nie zmienia funkcji widocznych w interfejsie — skraca drogę wiadomości, usuwa blokujący zapis całego `servers.json` i zmniejsza transfer strony. Pomiar wykonany tym samym skryptem, na tym samym komputerze (Windows 11, build release, loopback, 120 wiadomości na serwerze, 200 żądań HTTP; podana mediana):

| Metryka | 4.18.0 | 4.19.0 | Zmiana |
| --- | ---: | ---: | ---: |
| Start serwera | 68,2 ms | 69,2 ms | bez różnicy w granicach szumu |
| RAM bezczynnego serwera | 9,4 MB | 10,6 MB | +1,2 MB (cache interfejsu w pamięci) |
| Wysłanie wiadomości — mediana | 4,55 ms | **0,20 ms** | **22,8× szybciej** |
| Wysłanie wiadomości — p95 | 15,31 ms | **0,31 ms** | **49× szybciej** |
| `renderer.js` przez sieć | 445 926 B | **90 048 B** | **−80%** |
| Ponowne otwarcie interfejsu (ETag) | 3,21 ms, 200 OK | **0,53 ms, 304** | **6× szybciej, 0 B danych** |

Co zostało zmienione:

- **Zapis poza wątkiem wiadomości** — `servers.json` i pozostałe pliki są serializowane od razu, ale zapisywane przez jeden wątek w tle. Seria wiadomości zwija się do najnowszego stanu, a zapis jest atomowy (plik tymczasowy + podmiana), więc awaria w trakcie nie zostawia uszkodzonego JSON-a.
- **Jedna serializacja na broadcast** — wiadomość jest zamieniana na JSON raz i wysyłana do wszystkich połączeń jako współdzielony bufor, zamiast serializować ją osobno dla każdego odbiorcy.
- **Cache statyków w RAM** — interfejs nie jest już czytany z dysku przy każdym żądaniu. Serwer wysyła `ETag`, obsługuje `304 Not Modified` i `HEAD`, a odpowiedzi tekstowe są kompresowane Brotli (gotowe pliki `.br` z builda, bez obciążania CPU serwera).
- **Minifikacja i Brotli w buildzie** — `npm run web:build` tworzy `dist-web/` z mniejszym JS/CSS i plikami `.br`. Instalator Tauri dostaje analogicznie zminifikowane pliki przez `npm run desktop:prepare`.
- **Krótszy start UI** — animacja startowa kończy się w ok. 300 ms zamiast 520 ms.
- **Profil release** — pełne LTO i `opt-level = 3` dla serwera i powłoki.

Dla porównania: Discord Project Phoenix (wczesny build na Rust/GPUI) był opisywany jako ok. **290 MB RAM** i ok. **1 s startu**. Serwer Chill w powyższym teście zajmuje **10,6 MB** i startuje w **69 ms**; to nie jest pomiar całej aplikacji desktopowej, ale pokazuje, że backend i warstwa statyczna nie są wąskim gardłem.

Pomiar można powtórzyć:

```bash
npm run web:build
npm run bench:server -- ./rust/target/release/chill-server.exe chill 47991 ./dist-web
```

## Jak działają serwery

1. Otwórz Chill i kliknij **+** na pasku serwerów.
2. Wybierz **Utwórz serwer**, podaj nazwę i kolor. Serwer dostanie pierwszy kanał tekstowy `ogólny`.
3. Kliknij **Zaproś** w nagłówku i skopiuj link `chill://...`. Chill sam przygotuje bezpieczny adres internetowy.
4. Znajomy wybierze **+** → **Dołącz kodem** i wklei link — może być w innej sieci, nie musi być na tym samym Wi-Fi.
5. Oboje musicie mieć uruchomiony Chill. Host musi być online, żeby jego serwer działał.

Serwer działa na komputerze właściciela — nie ma centralnego serwera dla serwerów użytkowników. Gdy host wyłączy aplikację, pozostali zobaczą stan „Serwer offline”, a po jego powrocie Chill połączy się ponownie automatycznie.

### Oficjalny serwer Chill

- Każde nowe konto — w aplikacji desktopowej i na stronie publicznej — jest automatycznie dodawane do serwera **Chill**.
- Konta utworzone przed tą wersją dołączają przy następnym logowaniu albo odświeżeniu listy serwerów.
- Na stronie publicznej link zaproszenia to `https://chill-pl.alwaysdata.net/?invite=CHILL`.
- W aplikacji otwórz **Zaproś** na serwerze Chill — dostaniesz zwykły link `chill://...`, który działa w innych aplikacjach Chill.
- Serwer ma kanały `ogólny` i `aktulizacje`; nowe wersje Chill są tam opisywane.

Przy pierwszym zaproszeniu Chill pobiera mały program tunelujący Cloudflare (`cloudflared`, około 55 MB) do folderu danych aplikacji. Kolejne linki są gotowe od razu. Jeśli tunel nie może zostać uruchomiony, aplikacja pokaże błąd i skopiuje link lokalny, a przycisk **Spróbuj ponownie** ponowi próbę.

### Kanały

- Właściciel klika **+** obok listy kanałów, wybiera typ **Do pisania** lub **Głosowy**, wpisuje nazwę i tworzy kanał.
- Menu kanału otwiera się po kliknięciu kanału, prawym przyciskiem myszy albo skrótem **Shift+F10**. Zawiera ono: **Zaproś do kanału**, **Przypnij kanał na górę**, **Kopiuj link**, **Wycisz kanał**, **Ustawienia powiadomień**, **Przenieś do…**, **Edytuj kanał**, **Powiel kanał**, **Stwórz kanał tekstowy** i **Usuń kanał**. Menu widzi wyłącznie właściciel serwera.
- **Przypnij**, **Wycisz** i **Ustawienia powiadomień** zapisują się lokalnie dla danego konta i kanału. Przypięte kanały są na górze listy, a wyciszony kanał nie pokazuje powiadomień systemowych; poziom **Tylko wzmianki** przepuszcza wyłącznie wzmianki.
- **Kopiuj link** i **Zaproś do kanału** tworzą adres `chill://host:port/KOD?channel=<id>`, który po dołączeniu otwiera właściwy kanał.
- **Edytuj kanał** zmienia nazwę bez utraty historii. **Powiel kanał** tworzy kopię z nazwą `-kopia` i przenosi do niej do 300 ostatnich wiadomości (nowe identyfikatory, wspólne pliki głosowe są bezpiecznie współdzielone). **Przenieś do…** zmienia kolejność kanałów widoczną dla wszystkich członków. **Usuń kanał** usuwa kanał wraz z historią wiadomości tekstowych.
- Uprawnienia są sprawdzane także po stronie hosta — członek serwera nie widzi menu i nie może utworzyć, zmienić nazwy, powielić, przenieść ani usunąć kanału nawet przez bezpośrednie wywołanie protokołu.
- Kanały głosowe są oznaczone ikoną głośnika. Po wejściu na kanał mikrofon i słuchawki łączą się z pozostałymi osobami na żywo, a host serwera przesyła dźwięk między uczestnikami. Rozmowa działa, dopóki host jest online. W kanale głosowym nie można wysyłać wiadomości tekstowych.
- Ikony mikrofonu i słuchawek w dolnym pasku zapisują lokalnie stan wyciszenia oraz wybór urządzenia audio. Wyciszenie słuchawek wyłącza też dźwięk powiadomień.
- Po usunięciu wszystkich kanałów serwer pozostaje pusty; właściciel nadal może dodać nowy kanał. Ten stan jest zapisywany w `servers.json`.

## Znajomi i wiadomości prywatne

1. Wejdź na serwer i kliknij nazwę lub awatar innego członka (albo jego wiadomość).
2. W profilu wybierz **Dodaj do znajomych**.
3. Osoba pojawi się w **Wiadomościach prywatnych** — kliknij ją i napisz wiadomość.

Znajomi z serwera są zapisani dla Twojego konta lokalnie, a ich wiadomości prywatne przechodzą przez serwer hosta. Rozmowa działa, gdy host jest online; historia DM-ów serwerowych jest przechowywana w `servers.json` na komputerze hosta. Konto, które otrzyma wiadomość prywatną z serwera, automatycznie dodaje nadawcę do znajomych.

Konta lokalne na tym samym komputerze nadal pojawiają się w **Wiadomościach prywatnych** od razu — bez dodawania do znajomych.

## Profile, banery i kolekcja gier

- Kliknięcie nazwy, avatara albo wiadomości członka serwera otwiera kartę profilu: pełnowymiarowy baner, avatar nachodzący na baner, nazwa, `@handle`, odznaki, status, opis, liczba wspólnych znajomych i serwerów oraz kolekcja gier.
- Kolekcja pokazuje do sześciu kafelków, a pozostałe gry są schowane pod **+N**. Kliknięcie kafelka zmienia kartę gry. Karta pokazuje aktualnie uruchomioną grę (albo pierwszą z kolekcji), czas grania liczony od rozpoczęcia sesji oraz przyciski **Obserwuj na Medal** i **Pobierz Medal**. Obserwowanie zapisuje się lokalnie dla konta.
- Kliknięcie własnego profilu w dolnym lewym rogu wysuwa kartę z banerem, avatarem, odznakami, opisem i kolekcją gier. Menu karty pozwala edytować profil, zmienić status, włączać odznaki, przełączyć konto, skopiować ID i się wylogować. Karta zamyka się kliknięciem poza nią lub klawiszem **Esc**.
- W **Ustawieniach → Profil** zmienisz nazwę wyświetlaną i opis, wybierzesz avatar z gotowych emoji (np. kota) albo wgrasz własny obraz PNG/JPEG/WebP. Avatar jest przycinany do kwadratu, a obraz trafia do danych konta.
- Baner ma domyślnie czarny preset. Możesz wybrać inny gotowy wzór, zbudować własny gradient z dwóch kolorów, wzorem i emoji albo wgrać obraz. Podgląd w edytorze i karta profilu aktualizują się od razu.
- Odznaki **PIWO** i **CHILL** są przyznawane kontu; nowe konta zaczynają z PIWO. Kolekcja pozwala dodać do 12 gier z nazwą i platformą (Steam, Epic, Medal, Roblox lub inna).
- Profil konta jest zapisywany w `accounts.json`. Kopia pól profilu członka (handle, avatar, baner, odznaki, gry) trafia do `servers.json` hosta i jest rozsyłana do wszystkich połączonych osób, więc zmiany widać także po ponownym połączeniu.
- Wykrywanie gier działa lokalnie na każdym komputerze. Chill rozpoznaje setki znanych tytułów, przeszukuje biblioteki Steam, Epic, GOG, Xbox, EA, Ubisoft, Battle.net, Riot, Minecraft, Roblox i itch.io, a dla pozostałych gier stosuje heurystykę metadanych i ścieżki pliku. Ikona jest pobierana z EXE i skalowana do 64×64, a gdy jej brak — zastępuje ją emoji. Aktywność **Gra w …** jest przekazywana do serwera jako stan członka i nie nadpisuje lokalnego stanu innych kont.

## Mini: gry i aplikacje

- Zakładka **Mini** ma dwa widoki do wyboru: **Mini Gierki** i **Aplikacje**. Wybór jest zapamiętywany w pamięci aplikacji do końca sesji.
- **Mini Gierki** zawierają oryginalne produkcje Chill: **Ostatni Krąg** (battle royale 3D w trzeciej osobie) i **Pojedynek 1v1**. Instalacja i zapis stanu są lokalne; nie wymagają konta ani internetu.
- **Aplikacje** to skróty do TikTok, YouTube, Twitch, Instagram i Spotify. Aplikacja desktopowa otwiera je w osobnym oknie Tauri z tym samym profilem WebView2, więc logowanie na własne konto zostaje zapamiętane. Chill nie przechowuje haseł ani nie pośredniczy w logowaniu.
- Jeśli serwis blokuje logowanie w oknie WebView2, użyj **W przeglądarce** — strona otworzy się w domyślnej przeglądarce. W trybie publicznym (przeglądarka) karty aplikacji otwierają nową kartę.

## GIF-y

- Przycisk **GIF** znajduje się w polu pisania, obok emoji. Otwiera picker z kategoriami (`Wszystkie`, `KLIPY`, `Popularne`, `Reakcje`, `Śmieszne`, `Zwierzęta`, `Jedzenie`, `Gry`) i wyszukiwarką.
- Domyślnie widać cały katalog w dwóch kolumnach. Każdy GIF jest wyświetlany w całości, bez przycinania, a przewijanie prowadzi przez wszystkie pozycje aż do końca.
- Wyszukiwanie działa lokalnie, bez wysyłania zapytań do internetu. Ignoruje polskie znaki diakrytyczne i obsługuje proste synonimy, np. `kot`/`koty` oraz `serce`/`serca`.
- Katalog jest wbudowany w aplikację (`gifs.js`, 96 pozycji GIPHY + 40 pozycji KLIPY) — nie wymaga klucza API ani konta.
- Miniatury są ładowane dopiero przy przewijaniu. GIPHY używa lekkich podglądów `200w.webp`, a KLIPY animowanych WebP w wysokiej rozdzielczości. Wymiary pozycji są zapisane w katalogu, więc lista nie skacze podczas ładowania.
- Wybrany GIF jest wysyłany jako zwykły link: GIPHY `https://media.giphy.com/media/<id>/giphy.gif`, KLIPY `https://static2.klipy.com/...gif`. Dzięki temu działa w kanałach serwera i w DM-ach, a historia zapisuje się tak jak pozostałe wiadomości.
- W rozmowie link GIF-a jest rozpoznawany i wyświetlany jako obrazek: GIPHY z `giphy.webp`, KLIPY z animowanego WebP. Jeśli WebP się nie wczyta, aplikacja użyje GIF-a, a potem pokaże przycisk **Otwórz GIF**. Do wyświetlania potrzebne jest połączenie z internetem.
- W pickerze i pod wiadomościami znajdują się oznaczenia **Powered by GIPHY** i **Powered by KLIPY**. Pozycje KLIPY korzystają z publicznych linków do mediów, bez klucza API.

## Naklejki

- Przycisk naklejki znajduje się w polu pisania, obok emoji i GIF. Otwiera picker **Chill Pack** z kategoriami (`Wszystkie`, `Reakcje`, `Emocje`, `Zwierzęta`, `Jedzenie`, `Impreza`) i wyszukiwarką.
- Zestaw zawiera 24 wbudowane grafiki SVG (`stickers.js`) — działa bez internetu, klucza API i zewnętrznych licencji. Kategorie i podpisy są tłumaczone na polski i angielski.
- Wyszukiwanie działa lokalnie i po obu językach, np. `kot` znajdzie naklejkę **Kot**, a `cat` — **Cat**. Ignoruje polskie znaki diakrytyczne.
- Kliknięcie miniatury od razu wysyła naklejkę. W rozmowie jest wyświetlana jako obrazek, a w historii zapisuje się jako `chill-sticker://<id>` — dzięki temu działa w kanałach serwera, DM-ach lokalnych i serwerowych oraz po ponownym uruchomieniu.
- Wyszukiwarka wiadomości rozpoznaje nazwy naklejek, a powiadomienia pokazują `Naklejka • <nazwa>`.

## Wiadomości głosowe

- Przycisk mikrofonu w polu pisania nagrywa głosówkę. Podczas nagrywania widać czas i animację poziomu; **✕** anuluje, a **✓** wysyła nagranie. Maksymalna długość to 120 sekund, a nagrania krótsze niż 0,5 s są odrzucane.
- Nagranie powstaje w formacie Opus 48 kHz, mono, 64 kb/s. Przed zapisem głos przechodzi przez delikatny filtr górnoprzepustowy i kompresor wyrównujący poziom, a redukcja szumów i automatyczna regulacja głośności są włączone po stronie przechwytywania dźwięku. Dzięki temu mowa jest czystsza i nie „ucieka” przy cichym mówieniu.
- Po wysłaniu wiadomość zmienia się w odtwarzacz z przyciskiem play/pauza, paskiem postępu i czasem. Można klikać w pasek, aby przewinąć. Odtwarzanie działa w kanałach tekstowych serwera oraz w DM-ach lokalnych i serwerowych, także po ponownym uruchomieniu aplikacji.
- Historia przechowuje tylko lekki token `chill-voice://<id>?d=<sekundy>`; samo nagranie jest plikiem audio. Dzięki temu wiadomości pozostają tekstowe dla protokołu, a wyszukiwarka i powiadomienia rozpoznają je jako **Wiadomość głosowa** (np. `Wiadomość głosowa • 0:02`).
- Pliki audio hostowanych serwerów i lokalnych DM-ów trafiają do `%APPDATA%\Chill\voice`, a metadane do `voice/index.json` na komputerze hosta. Plik jest usuwany razem z wiadomością, po skróceniu historii albo po usunięciu kanału/serwera; osierocone nagrania są czyszczone automatycznie.
- Dostęp do pliku jest powiązany z aktywną sesją i członkostwem w serwerze. Token jest ważny przez 7 dni i jest unieważniany po rozłączeniu, więc odtwarzanie wymaga połączenia z serwerem, do którego należy rozmowa.
- Do nagrywania potrzebny jest mikrofon. Jeśli w dolnym pasku wybrano konkretne urządzenie wejściowe, nagrywanie użyje właśnie jego (z bezpiecznym powrotem do domyślnego mikrofonu).
- Wyszukiwarka wiadomości znajduje głosówki po słowach `głosówka`, `nagranie`, `audio`, `voice message` i pokrewnych, również bez polskich znaków diakrytycznych.

## Pliki i załączniki

- Przycisk spinacza w polu pisania pozwala wysłać dowolny plik o rozmiarze do **64 MB**. Limit jest taki sam w aplikacji desktopowej i w publicznej wersji w przeglądarce.
- Duże pliki są strumieniowane na dysk, więc wysyłanie nie obciąża pamięci komputera hosta. Podczas wysyłania widać pasek postępu i procent; **✕** przy załączniku anuluje transfer, a plik zostaje w polu pisania, żeby można było spróbować ponownie.
- Postęp jest liczony z rzeczywistych bajtów, a nie z szacowanego czasu. Wolne, ale postępujące wysyłanie nie kończy się przedwcześnie — transfer przerywa się dopiero po 90 sekundach bez jakiegokolwiek ruchu.
- Obrazy, wideo i audio są odtwarzane lub pokazywane bezpośrednio w rozmowie; pozostałe pliki mają nazwę, rozmiar i przycisk **Pobierz plik**.
- Historia przechowuje tylko lekki token `chill-file://<id>?n=<nazwa>&m=<typ>&s=<rozmiar>`; sam plik trafia do `attachments/` na komputerze hosta, a metadane do `attachments/index.json`. Plik jest usuwany razem z wiadomością, po skróceniu historii albo po usunięciu kanału/serwera.
- Dostęp do załącznika jest powiązany z aktywną sesją i członkostwem w serwerze. Pobieranie obsługuje zakresy bajtów, więc odtwarzanie wideo i wznawianie pobierania działają bez pobierania całego pliku od nowa.
- Uprawnienia są sprawdzane także po stronie hosta — bez aktywnej sesji nie można pobrać ani usunąć załącznika, nawet znając jego identyfikator.

## Rozmowy głosowe i udostępnianie ekranu

- Kliknij kanał głosowy, aby dołączyć. Na dole po lewej pojawi się panel połączenia z przyciskami mikrofonu, słuchawek, udostępniania ekranu, ustawień, zaproszenia i rozłączenia. Te same akcje są dostępne pod listą uczestników.
- Dźwięk jest przesyłany na żywo przez połączenie z hostem serwera — działa w sieci lokalnej i przez tunel Cloudflare. Host musi być online, a jego łącze musi mieć zapas przepustowości dla rozmowy i ewentualnego udostępniania ekranu.
- Kliknij ikonę monitora, wybierz zakładkę **Cały ekran** albo **Aplikacja**, a następnie wskaż konkretny ekran lub okno. Podgląd pojawia się od razu u wszystkich osób w kanale, a w panelu i na liście obecnych widać, kto udostępnia.
- Udostępniany obraz jest wysyłany jako seria klatek JPEG (do 10 na sekundę, maksymalnie 1280×720). Dźwięk systemowy nie jest przesyłany — udostępniany jest tylko obraz.
- W jednym kanale może udostępniać ekran tylko jedna osoba. Druga osoba zobaczy komunikat **Ktoś już udostępnia ekran na tym kanale.** Udostępnianie kończy się po kliknięciu monitora, zatrzymaniu go w systemowym pasku udostępniania, rozłączeniu z kanałem albo utracie dostępu do przechwytywanego okna.
- Klatki ekranu nie są zapisywane na dysku. Host przekazuje je wyłącznie osobom aktualnie przebywającym na tym samym kanale głosowym.

## Wygląd, dostępność i dźwięk

- **Ustawienia → Wygląd** zawiera presety, motyw, akcent, kształt, tło, styl wiadomości, skalowanie całego interfejsu i kompaktowy układ. Wszystkie zmiany działają od razu i zapisują się osobno dla każdego konta.
- Preset **Discord** ustawia ciemny motyw, fioletowy akcent, kwadratowe kształty i płaski styl wiadomości. Presety **Zorza**, **Zachód słońca** i **Ocean** łączą gradientowe tło z dopasowanym akcentem.
- **Ustawienia → Dostępność** pozwala wybrać rozmiar tekstu wiadomości, ograniczyć animacje i włączyć wysoki kontrast.
- **Ustawienia → Głos i dźwięk** zawiera wybór mikrofonu i słuchawek, test mikrofonu z miernikiem poziomu, redukcję szumów, automatyczną głośność, usuwanie echa oraz głośność wiadomości głosowych. Ustawienia przetwarzania dotyczą nowych nagrań.

## Język interfejsu

1. Otwórz **Ustawienia** → **Język**.
2. Wybierz **Polski** albo **English**. Zmiana jest natychmiastowa i obejmuje cały interfejs, komunikaty oraz menu tray.
3. Wybór jest zapamiętywany osobno dla każdego konta i jako język domyślny dla logowania.

Domyślnym językiem jest polski. Język interfejsu jest przechowywany lokalnie (`language.json` oraz ustawienia konta w pamięci przeglądarki aplikacji).

### Internet

- **Nie musisz nic konfigurować na routerze.** Chill uruchamia tymczasowy tunel Cloudflare i tworzy link `chill://<losowa-nazwa>.trycloudflare.com:443/KOD?tls=1`.
- Połączenie jest szyfrowane przez HTTPS/WSS, a ruch przechodzi przez Cloudflare. Host nie wystawia portu `47830` bezpośrednio do internetu.
- Wymagany jest dostęp do `trycloudflare.com` i `github.com` (pierwsze pobranie `cloudflared`). Jeśli sieć blokuje Cloudflare, aplikacja wróci do linku lokalnego.
- Link internetowy jest ważny do zakończenia procesu `cloudflared`. Po restarcie Chill host musi otworzyć **Zaproś** i wysłać znajomym nowy link.
- Darmowy tunel Cloudflare nie ma gwarancji dostępności (to rozwiązanie testowe Cloudflare). Do stałej pracy warto użyć własnego tunelu Cloudflare z domeną albo VPN mesh.
- Host musi mieć włączony komputer i uruchomiony Chill.

### Sieć lokalna

- Oba komputery muszą być w tej samej sieci Wi-Fi/LAN.
- Windows może zapytać o dostęp do sieci — zezwól aplikacji w sieciach prywatnych.
- Domyślny port to **47830 (TCP)**.
- Stare linki `chill://192.168.x.x:47830/KOD` nadal działają w sieci lokalnej. Jeśli adres IP hosta się zmieni, wygeneruj nowy link.
- Gdy dostęp do internetu jest niedostępny, Chill pokazuje i kopiuje właśnie taki link lokalny.

## Konta i bezpieczeństwo

Konta są **lokalne** — nie ma chmury ani zewnętrznego serwera uwierzytelniania.

- Hasła są hashowane algorytmem **scrypt** z losową solą.
- Sesja „Zapamiętaj mnie” to losowy token zapisany w danych aplikacji.
- Po pięciu nieudanych próbach logowania konto jest chwilowo blokowane.
- Dane trafiają do `%APPDATA%\Chill`:
  - `accounts.json` — konta i sesja,
  - `chat-data.json` — lokalne wiadomości prywatne,
  - `servers.json` — hostowane i dołączone serwery, kanały (typ tekstowy/głosowy), członkowie, historia kanałów i wiadomości prywatne serwera,
  - `voice/` — pliki audio wiadomości głosowych hostowanych serwerów i lokalnych DM-ów oraz `voice/index.json` z metadanymi,
  - `tunnel/cloudflared.exe` — program tunelu Cloudflare pobierany przy pierwszym zaproszeniu internetowym,
  - `language.json` — język interfejsu używany przez okno i menu tray.
- Odinstalowanie aplikacji usuwa także te dane.
- Serwer nie ma centralnego systemu kont — dostęp reguluje kod zaproszenia. Link traktuj jak hasło.

## Uruchomienie ze źródeł

```bash
npm install
npm run desktop:dev
```

## Tryb przeglądarki

Chill można otworzyć w zwykłej przeglądarce, korzystając z tych samych kont, serwerów i historii co aplikacja desktopowa. Uruchom aplikację Tauri (serwer działa wtedy w środku) i otwórz `http://127.0.0.1:47830/`, albo uruchom sam serwer Rust:

```bash
cargo run --release --manifest-path rust/Cargo.toml -p chill-server
```

Serwer nasłuchuje domyślnie na `http://127.0.0.1:47830/`. Nie uruchamiaj jednocześnie aplikacji Tauri i osobnego serwera na tym samym porcie.

- Interfejs jest serwowany przez wbudowany serwer HTTP Chill, a operacje kont, serwerów i ustawień przechodzą przez lokalny most `/api/bridge`.
- Tryb przeglądarki działa wyłącznie na tym komputerze (loopback) i jest chroniony ciasteczkiem `chill_web`. Nie jest wystawiany przez tunel Cloudflare ani do sieci LAN.
- Wylogowanie w przeglądarce wylogowuje również aplikację desktopową, ponieważ oba interfejsy używają tej samej sesji.
- Powiadomienia korzystają z API przeglądarki, a autostart jest tylko lokalnym ustawieniem przeglądarki. Udostępnianie ekranu otwiera systemowe okno wyboru przeglądarki; dźwięk systemowy nie jest przesyłany.
- Skala interfejsu (75–150%) działa również w przeglądarce — przy powiększeniu układ przełącza się na węższy wariant, więc paski i pola pisania nie są ucinane.

## Publiczna wersja w przeglądarce (hosting 24/7)

Chill może działać jako publiczna strona internetowa. Każdy może otworzyć adres w przeglądarce, zarejestrować się, zalogować i korzystać z serwerów, kanałów, wiadomości prywatnych, profili, rozmów głosowych oraz udostępniania ekranu — bez instalowania aplikacji. Wersja desktopowa pozostaje opcjonalna i korzysta z tych samych danych, jeśli uruchomisz ją na tym samym folderze danych.

Serwer publiczny to binarka Rust — nie wymaga Node ani Electrona:

```bash
cargo build --release --manifest-path rust/Cargo.toml -p chill-server
CHILL_PUBLIC_WEB=1 \
CHILL_PUBLIC_URL=https://chill.example.com \
CHILL_DATA_DIR=/data \
CHILL_WEB_ROOT=/app \
./rust/target/release/chill-server
# http://127.0.0.1:47830/
```

Wersja Node (`node main.js --public-web`) pozostaje wyłącznie jako awaryjna ścieżka rollbacku i korzysta z tych samych plików danych.

- `CHILL_PUBLIC_URL` — publiczny adres strony, np. `https://chill.example.com`. Służy do budowania linków zaproszeń i poprawnego rozpoznawania źródła żądań.
- `CHILL_DATA_DIR` — trwały folder z kontami, serwerami, historią i sesjami przeglądarek.
- `PORT` lub `CHILL_PORT` — port nasłuchiwania (domyślnie `47830`).
- `CHILL_HOST` — opcjonalny adres nasłuchiwania procesu, np. `127.0.0.1` za reverse proxy. W Dockerze zostaw `0.0.0.0`; dostęp z zewnątrz kontroluj przez `CHILL_BIND_ADDRESS` w `.env`.
- `CHILL_WEB_ROOT` — katalog z `index.html` i pozostałymi plikami interfejsu. W produkcji wskaż katalog `dist-web` wygenerowany przez `npm run web:build`.

### Build produkcyjny interfejsu

```bash
npm ci
npm run web:build
CHILL_WEB_ROOT="$PWD/dist-web" ./rust/target/release/chill-server
```

`web:build` minifikuje JS/CSS bez zmiany nazw globalnych (skrypty nadal współdzielą zakres, jak w źródłach) i zapisuje obok każdego pliku tekstowego wariant Brotli. Serwer wysyła `.br` tylko wtedy, gdy plik jest nowszy od źródła, więc po zmianie UI wystarczy ponownie uruchomić build. Katalog `dist-web/` jest ignorowany przez git.

### Docker (zalecany sposób hostingu)

1. Skopiuj `.env.example` do `.env` i wpisz swój publiczny adres w `CHILL_PUBLIC_URL`.
2. Zbuduj i uruchom kontener:

   ```bash
   docker compose up -d --build
   ```

3. Otwórz `CHILL_PUBLIC_URL`. Dane są przechowywane w wolumenie `chill-data`, więc przetrwają restart i przebudowę kontenera.
4. Aktualizacja: `git pull`, a następnie `docker compose up -d --build`. Wszyscy użytkownicy dostaną nową wersję po odświeżeniu strony.

Bez Dockera uruchom binarkę pod dowolnym menedżerem procesów (systemd, supervisord, Render, Railway, Fly.io itp.). Ustaw `CHILL_HOST=127.0.0.1` za reverse proxy albo `0.0.0.0` w kontenerze. `CHILL_WEB_ROOT` powinien wskazywać katalog z `index.html` i plikami interfejsu.

### Domena, HTTPS i reverse proxy

Przeglądarka udostępnia mikrofon i ekran tylko w bezpiecznym kontekście, dlatego publiczna wersja powinna działać przez HTTPS. Przykładowy `Caddyfile` zawiera gotową konfigurację: podmień domenę, ustaw `CHILL_PUBLIC_URL=https://twoja-domena` i przekieruj ruch na `127.0.0.1:47830`. Jeśli Caddy działa na tym samym serwerze co Docker, ustaw w `.env` `CHILL_BIND_ADDRESS=127.0.0.1`, żeby port kontenera nie był widoczny bezpośrednio z internetu. Przy uruchomieniu bez Dockera ustaw `CHILL_HOST=127.0.0.1`.

### Aktualizacje strony

`/api/version` zwraca wersję oraz skrót builda. Otwarta strona sprawdza go co minutę i po powrocie do karty; gdy build się zmieni, pokazuje polski lub angielski pasek „Dostępna jest nowa wersja Chill” z przyciskiem odświeżenia. Wdrożenie nowej wersji na serwerze aktualizuje wszystkich użytkowników — nie trzeba instalować niczego na ich komputerach.

### Ograniczenia wersji publicznej

- Import z Discorda i automatyczne wykrywanie gier są dostępne tylko w aplikacji desktopowej.
- Znajomi są zapisywani w pamięci przeglądarki (`localStorage`), więc są widoczni na tym urządzeniu. Konta, serwery, kanały, wiadomości, profile i sesje są przechowywane na serwerze.
- Publiczna strona nie ma panelu administracyjnego. Kopię zapasową danych robi się przez backup wolumenu lub katalogu `CHILL_DATA_DIR`; hasła są przechowywane jako skróty, nigdy jawnie.
- Link zaproszenia ma postać `https://twoja-domena/?invite=KOD` i można go wysłać każdemu. Traktuj go jak hasło dostępu do serwera.

## Budowanie aplikacji desktopowej (Tauri + Rust)

Jedyną publikowaną aplikacją desktopową jest Tauri. Powłoka znajduje się w `rust/chill-desktop` i korzysta z tego samego interfejsu HTML/CSS/JS oraz tych samych plików danych. Serwer czatu działa w niej jako biblioteka Rust (`rust/chill-server`), a okno otwiera lokalny adres `http://127.0.0.1:<port>` w WebView2. Użytkownik końcowy nie potrzebuje Rusta ani Node — otrzymuje gotowy instalator.

Do zbudowania instalatora na komputerze budującym potrzebne są:

- Rust (toolchain MSVC) oraz Visual Studio Build Tools,
- Node.js i zainstalowane zależności (`npm install`),
- WebView2 Runtime (Windows 10/11 ma go zwykle fabrycznie).

```bash
npm run desktop:dev    # uruchomienie developerskie
npm run desktop:build  # instalator NSIS
```

Wynik: `rust/target/release/bundle/nsis/Chill_<wersja>_x64-setup.exe`.

Dane desktopowe trafiają domyślnie do `%APPDATA%\Chill` (albo do `CHILL_DATA_DIR`). Aplikacja nasłuchuje na porcie `47830` i w razie zajętości próbuje kolejnych portów z zakresu `47830–47839`. Tray, autostart, powiadomienia, aktualizacje, wykrywanie gier i otwieranie linków zewnętrznych działają przez IPC Tauri. Udostępnianie ekranu korzysta z systemowego wyboru źródła WebView2. Instalator rejestruje schemat `chill://`, a linki zaproszeń działają zarówno przy zimnym starcie, jak i gdy aplikacja jest już uruchomiona lub schowana do zasobnika.

## Aktualizacje

Repozytorium jest ustawione w `main.js`:

```js
const GITHUB_REPO = 'HyperZmylka/chill';
```

Aplikacja sprawdza `https://api.github.com/repos/HyperZmylka/chill/releases/latest`
2 sekundy po starcie i potem co 4 godziny. Jeśli tag wydania jest nowszy niż
wersja aplikacji, Chill sam pobiera instalator, pokazuje postęp i uruchamia go,
a następnie zamyka się, żeby aktualizacja mogła się dokończyć. Nie ma pytania
o zgodę ani przycisku do klikania.

> Automatyczne instalowanie działa w wersjach **4.0.1 i nowszych**. Użytkownicy
> z 4.0.0 muszą ostatni raz pobrać instalator ręcznie — kolejne aktualizacje będą
> już w pełni automatyczne.

Szczegóły wydawania nowej wersji: [GITHUB-UPDATER.md](GITHUB-UPDATER.md).

## Architektura

- `main.js` — okno, tray (także w języku interfejsu), konta, hostowanie serwerów (HTTP/WebSocket), walidacja uprawnień kanałów, `servers.json`, `language.json`, przechowywanie i serwowanie nagrań głosowych, aktualizacje, serwowanie interfejsu i most `/api/bridge` w trybie przeglądarki oraz tryb publicznego serwera.
- `preload.js` — bezpieczny most `window.chill` (context isolation).
- `main.js` — legacy backend Node, używany już tylko jako awaryjna ścieżka rollbacku i do testów porównawczych; produkcja działa na `rust/chill-server`.
- `electron-shim.js` - zamiennik API Electrona pozwalający uruchomić legacy backend przez `node main.js --server` bez instalowania Electrona.
- `chill-web.js` — most `window.chill` dla trybu przeglądarki, powiadomienia, autostart, skalowanie interfejsu i pasek aktualizacji strony.
- `tauri-desktop.js` — most `window.chill` dla powłoki Tauri: IPC, autostart, powiadomienia, źródła ekranu, odznaka, aktualizacje i wykrywanie gier.
- `rust/chill-server` — serwer HTTP/WebSocket zgodny z Node: konta, serwery, kanały, DM-y, głos, zaproszenia i tryb publiczny; korzysta z tych samych plików JSON.
- `rust/chill-desktop` — powłoka Tauri: osadzony serwer Rust, okno z lokalnym UI, tray, autostart, pojedyncza instancja, aktualizacje i wykrywanie gier.
- `renderer.js` — logowanie, serwery, kanały tekstowe/głosowe i ich menu (przypinanie, wyciszanie, powiadomienia, edycja, powielanie, przenoszenie), zaproszenia, profile i znajomi, DM-y, emoji, GIF-y, naklejki, nagrywanie i odtwarzanie wiadomości głosowych, wzmianki `@`, motywy, ustawienia, tłumaczenia PL/EN, powiadomienia.
- `game-detect.js` — wykrywanie uruchomionych gier: znane procesy, katalog bibliotek, heurystyka, cache ikon i odczyt ikony z EXE.
- `appearance.js` — wspólne presety wyglądu, walidacja kolorów i opcji oraz dobór czytelnego koloru tekstu akcentu.
- `gifs.js` — statyczny katalog GIF-ów (96 pozycji GIPHY + 40 KLIPY, bez klucza API).
- `stickers.js` — wbudowany zestaw 24 naklejek SVG.
- `voice.js` — wspólne helpery wiadomości głosowych: tokeny, czasy, typy MIME i tekst wyszukiwania.
- `tunnel.js` — pobieranie i weryfikacja `cloudflared` oraz zarządzanie tymczasowym tunelem Cloudflare.
- `index.html` / `style.css` — interfejs Chill.

Czat serwerów działa przez wbudowany serwer WebSocket na porcie `47830`. Każdy hostowany serwer jest dostępny pod kodem zaproszenia; wiadomości, członkowie i DM-y serwerowe są zapisywani w `servers.json`. Nagrania głosowe są przesyłane przez uwierzytelnione endpointy HTTP `/voice` i przechowywane w `voice/`. Do zaproszeń internetowych Chill uruchamia `cloudflared tunnel --url http://127.0.0.1:47830` i udostępnia ten sam serwer przez WSS/HTTPS.

## Zmienne środowiskowe (opcjonalne)

- `PORT` / `CHILL_PORT` — port serwera HTTP i WebSocket (domyślnie `47830`).
- `CHILL_HOST` — adres nasłuchiwania serwera (domyślnie wszystkie interfejsy; za reverse proxy użyj `127.0.0.1`).
- `CHILL_DATA_DIR` — folder danych aplikacji (domyślnie `%APPDATA%\Chill`, a w trybie serwera `./chill-data`).
- `CHILL_WEB=1` — uruchamia lokalny tryb przeglądarki (równoważny z `--web`).
- `CHILL_PUBLIC_WEB=1` — uruchamia publiczny serwer WWW (równoważny z `--public-web`).
- `CHILL_SERVER=1` — uruchamia tryb serwera bez okna (równoważny z `--server`).
- `CHILL_PUBLIC_URL` — publiczny adres strony używany w linkach zaproszeń, np. `https://chill.example.com`.
- `CHILL_BUILD_ID` — opcjonalny identyfikator builda zwracany przez `/api/version`; domyślnie liczony z plików interfejsu.
