# Haladási napló – Könyvtári kölcsönző API

Féléves beadandó (levelező tagozat), leadási határidő: 2026. december 13. 23:59

## Állapot feladatonként

| # | Feladat | Állapot |
|---|---------|---------|
| 1 | Követelmények és domain modell | Kész |
| 2 | Architektúra-terv és CQRS | Kész |
| 3 | Szoftverterv (mappák, szekvenciadiagram, DTO-k) | Kész |
| 4 | Rendszerterv és adatbázis-leírás | Kész |
| 5 | REST API specifikáció | Kész |
| 6 | Prototípus I – alap, adatbázis, CRUD | Kész |
| 7 | Prototípus II – autentikáció és jogosultság | Kész |
| 8 | Prototípus III – email, DI, logging, CORS | Kész |
| 9 | Prototípus IV – Redis, külső API, leadás | Kész |

## Napló

### 2026-11-29
- Téma kiválasztva: könyvtári kölcsönző (külső API: Open Library).
- Elkészült a tervezési dokumentáció első változata az 1–3. feladattal: `docs/Tervezési dokumentáció.pdf`.
- A dokumentáció átnézve, a talált hibák nagy része javítva.
- A repó létrehozva, ez az első commit.
- Következő lépés: a 4. és az 5. feladat elkészítése, valamint a maradék apró javítások.

### 2026-12-03
- Elkészült a tervezési dokumentáció 4. (rendszerterv, adatbázis) és 5. (REST API specifikáció) része.
- A dokumentáció átnézve, a talált ellentmondások javítva.

### 2026-12-04
- Elkészült az első prototípus (6. feladat): a projekt alapjai, az adatbázis és a könyvek kezelése (felvétel, listázás, módosítás, törlés).
- A tervezési dokumentációban a kiadási év opcionális mezőként egységesítve.
- Következő lépés: a 7. feladat, vagyis a regisztráció, a bejelentkezés és a jogosultságkezelés.

### 2026-12-05
- Elkészült a 7. feladat programozási része: regisztráció, bejelentkezés és jogosultságkezelés (tag és admin szerepkör).
- A kezdő admin felhasználó az első indításkor automatikusan létrejön.

### 2026-12-06
- Az oktatói visszajelzés és a mintaprojekt alapján átalakítottam a mappastruktúrát: az entitások a Domain rétegbe kerültek.
- A tervezési dokumentáció kiegészítve a VI. fejezettel (autentikáció), a mappastruktúra és a végponttáblázat javítva.
- A 8. feladatból a függőséginjektálás (container.ts) már elkészült az átalakítással.
- Következő lépés: a 8. feladat többi része, vagyis az üdvözlő email, a naplózás és a CORS.

### 2026-12-10
- 8. feladat: a regisztrációkor üdvözlő email megy ki (Nodemailer, Handlebars sablon). A teszteléshez a docker-compose egy Mailpit fake SMTP-szervert is elindít, így nem kell külső fiók.
- 8. feladat: a naplózás Winstonnal történik, a jelszavak és a tokenek nem kerülnek a naplóba. A CORS egyetlen, a `.env`-ben megadott origint enged.
- Elkészült a kölcsönzés: indítás, visszavétel és listázás, a tervben szereplő üzleti szabályokkal (5-ös limit, késedelmi tiltás, 30 napos határidő).
- 9. feladat: Redis cache a könyvlistán (cache-aside, 60 mp TTL). A kulcs könyv létrehozásakor, módosításakor, törlésekor, kölcsönzéskor és visszavételkor törlődik.
- 9. feladat: könyv importálása ISBN alapján az Open Library API-ból; ha a külső szolgáltatás nem érhető el, a válasz 502.
- 9. feladat: README a tesztfelhasználókkal, Postman-gyűjtemény és environment, kitöltött `.env.example`.
- Az oktatói minták alapján a naplózót (ILogger) és a cache-t (ICacheService) az Application réteg interfészen keresztül, a konstruktorban kapja meg, így nem függ az Infrastructure rétegtől.
- A tervezési dokumentáció kiegészítve: hibakódok, a prototípus eltérései a tervtől (Mailpit), továbbfejlesztési lehetőségek, cache-invalidálás.
