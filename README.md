# Könyvtári kölcsönző API

REST API egy könyvtár katalógusának, példányainak és kölcsönzéseinek kezeléséhez.
Technológiák: Node.js, TypeScript, Express, TypeORM, PostgreSQL, Redis.

A tervezési dokumentáció: [docs/Tervezési dokumentáció.pdf](docs/Tervezési%20dokumentáció.pdf)

## Előfeltételek

- **Node.js 20 vagy újabb** (és a hozzá tartozó npm). A `redis` és a `nodemailer` csomag
  régebbi verzión nem fut. Ellenőrzés: `node -v`
- **Docker** a **Docker Compose v2**-vel (a `docker compose` parancs, pl. Docker Desktop)
- Szabad portok: `3000` (API), `5432` (PostgreSQL), `6379` (Redis), `1025` és `8025` (Mailpit)
- Internetkapcsolat a könyvimporthoz (`POST /api/v1/books/import`, Open Library API).
  Nélküle az API ettől még működik, az import végpont 502-t ad.

## Futtatás

1. Függőségek telepítése:
   ```bash
   npm install
   ```
2. Környezeti változók: másold le a `.env.example` fájlt `.env` néven. A benne lévő értékek
   helyi fejlesztéshez módosítás nélkül működnek (a `docker-compose.yml` is ezeket használja):
   ```bash
   cp .env.example .env
   ```
3. Adatbázis, Redis és a teszt SMTP-szerver (Mailpit) indítása Dockerrel:
   ```bash
   docker compose up -d
   ```
4. Fejlesztői szerver indítása (automatikus újraindulással):
   ```bash
   npm run dev
   ```
5. Éles futtatás (előbb le kell fordítani):
   ```bash
   npm run build
   npm start
   ```

A szerver alapértelmezetten a `http://localhost:3000` címen fut. Állapotellenőrzés: `GET /health`.

## Tesztfelhasználók

| Szerepkör | Email | Jelszó | Létrehozás |
|-----------|-------|--------|------------|
| Admin (könyvtáros) | `admin@library.local` | `Admin12345` | Első indításkor automatikusan (a `.env` `ADMIN_*` értékeiből) |
| Tag | `tag@library.local` | `Tag12345` | A Postman-gyűjtemény „Regisztráció (teszt tag)” kérése hozza létre |

Ezek csak helyi tesztelésre szolgálnak, éles környezetben a `.env` értékeit le kell cserélni.

## Postman-gyűjtemény

A [postman/library-api.postman_collection.json](postman/library-api.postman_collection.json)
fájl az összes végpontot tartalmazza, sikeres és hibás esetekkel (400, 401, 403, 404, 409).
Importálás után a gyűjtemény sorrendben futtatható (Collection Runner): a bejelentkezések a
tokeneket, a létrehozások az azonosítókat gyűjteményváltozókba mentik, és minden kérés
ellenőrzi a várt státuszkódot. Üres adatbázissal érdemes futtatni, mert a regisztráció és a
könyvek létrehozása második futtatásra már 409-et ad.

Mellette a [postman/library-api.postman_environment.json](postman/library-api.postman_environment.json)
egy „helyi fejlesztés” environment. Importálása nem kötelező (a gyűjtemény nélküle is fut), de
ha ki van választva, a beállítások innen jönnek, és a kapott tokenek, azonosítók is ide mentődnek:

- `baseUrl`: a szerver címe (alapértelmezetten `http://localhost:3000`)
- `adminEmail`, `adminPassword`, `userEmail`, `userPassword`: a tesztfelhasználók belépési adatai
- `adminToken`, `userToken`: a bejelentkezéskor kapott JWT-k; kézzel is beírhatók
- `bookId`, `importedBookId`, `loanId`, `userId`, `tempUserId`: a létrehozott erőforrások azonosítói

Más szerver vagy más belépési adatok esetén elég egy új environmentet létrehozni (vagy ezt
módosítani), a gyűjteményhez nem kell hozzányúlni.

## Bejelentkezés és jogosultság

Regisztrációval mindig `user` szerepkörű fiók jön létre. A kezdő admin felhasználót az első
indításkor egy adatbetöltő migráció hozza létre a `.env` fájl `ADMIN_NAME`, `ADMIN_EMAIL` és
`ADMIN_PASSWORD` értékeivel. A migráció csak egyszer fut le (a TypeORM a `migrations` táblában
tartja nyilván), és ha a változók hiányoznak, a szerver hibaüzenettel leáll.

Sikeres bejelentkezéskor (`POST /api/v1/auth/login`) a válasz egy JWT tokent tartalmaz
(lejárat: `JWT_EXPIRES_IN`, alapértelmezetten 1 óra). A védett végpontoknál ezt a fejlécben kell küldeni:

```
Authorization: Bearer <token>
```

Token nélkül vagy lejárt tokennel a válasz `401`, admin jog nélkül `403`.

## CORS

Böngészőből csak egyetlen frontend-origin hívhatja az API-t, ezt a `.env` `CORS_ORIGIN`
változója adja meg (például `http://localhost:5173`). Ha nincs megadva, más originről érkező
böngészős kérést az API nem engedélyez, és indításkor figyelmeztetést naplóz. A CORS csak a
böngészőkre vonatkozik, a Postman és a curl ettől függetlenül működik.

## Gyorsítótár (Redis)

A könyvlista (`GET /api/v1/books`) cache-aside mintával a Redisben tárolódik `REDIS_TTL`
másodpercig (alapértelmezetten 60). A kulcs törlődik, ha a lista tartalma megváltozik:
könyv létrehozásakor, módosításakor és törlésekor, valamint kölcsönzéskor és visszavételkor
(ezek az elérhető példányok számát változtatják meg).

Ha a Redis nem fut, az API cache nélkül, közvetlenül az adatbázisból szolgálja ki a kéréseket,
és ezt egyszer figyelmeztetésként naplózza. A Redis újraindulása után a cache magától újra működik.

## Email-küldés tesztelése (fake SMTP)

A rendszer regisztrációkor üdvözlő emailt küld. Fejlesztés és tesztelés közben nem kell hozzá
valódi postafiók: a `docker compose up` egy [Mailpit](https://mailpit.axllent.org/) konténert
(`library-mailpit`) is elindít. Ez egy helyi, hamis SMTP-szerver. Fogadja az alkalmazás leveleit,
de **nem kézbesíti őket valódi címre**, hanem egy webes felületen megjeleníti.

- SMTP: `localhost:1025` (titkosítás nélkül, bármilyen felhasználónév és jelszó elfogadva)
- Webes felület a beérkezett levelekhez: **http://localhost:8025**

A levelek csak a konténer memóriájában tárolódnak, újraindításkor elvesznek.

A `.env.example` SMTP-beállításai alapból a Mailpitre mutatnak:

```
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_USER=teszt
SMTP_PASS=teszt
SMTP_FROM="Könyvtár <noreply@library.local>"
```

Más szolgáltatóra (Mailtrap, Ethereal vagy éles SMTP-szerver) a kód módosítása nélkül át lehet
állni: csak az `SMTP_*` értékeket kell átírni a `.env` fájlban. A titkosítás módját a port
határozza meg, külön beállítani nem kell: a 465-ös porton a kapcsolat kezdettől SSL/TLS-sel
titkosított, a többi porton (például 587) a szerver támogatása esetén STARTTLS-sel vált át
titkosítottra. Gmail esetén (és sok más szolgáltatónál) a fiók jelszava helyett alkalmazásjelszó kell.

Ha az email küldése nem sikerül (például nem fut az SMTP-szerver), a regisztráció ettől még
sikeres, a hibát a szerver csak naplózza.

## Adatbázis-séma

Fejlesztés közben a TypeORM `synchronize` beállítása be van kapcsolva, így az adatbázis
táblái automatikusan az entitásokhoz igazodnak (`NODE_ENV=production` esetén kikapcsol).

**Éles környezetben ez nem használható**, mert adatvesztést okozhat. Ott a sémaváltozásokat
is TypeORM migrációkkal kellene kezelni. Jelenleg csak az adatbetöltés (kezdő admin) történik
migrációval: ezt a szerver a séma szinkronizálása után futtatja.

## Végpontok (jelenlegi állapot)

| Metódus | URL | Leírás | Szerepkör | Sikeres státusz |
|---------|-----|--------|-----------|-----------------|
| POST | `/api/v1/auth/register` | Regisztráció | Publikus | 201 |
| POST | `/api/v1/auth/login` | Bejelentkezés, JWT kiadása | Publikus | 200 |
| GET | `/api/v1/auth/me` | Saját profil | Felhasználó/Admin | 200 |
| GET | `/api/v1/books` | Könyvek listázása | Publikus | 200 |
| GET | `/api/v1/books/:id` | Egy könyv adatai | Publikus | 200 |
| POST | `/api/v1/books` | Új könyv és példányainak felvétele | Admin | 201 |
| POST | `/api/v1/books/import` | Könyv importálása ISBN alapján az Open Libraryből (`{"isbn": "...", "copyCount": 1}`) | Admin | 201 |
| PATCH | `/api/v1/books/:id` | Könyv adatainak részleges módosítása | Admin | 200 |
| DELETE | `/api/v1/books/:id` | Könyv logikai törlése | Admin | 204 |
| GET | `/api/v1/loans` | Kölcsönzések: tagnak a sajátjai, adminnak az összes | Felhasználó/Admin | 200 |
| POST | `/api/v1/loans` | Kölcsönzés indítása egy könyv szabad példányára (`{"bookId": 1}`) | Felhasználó/Admin | 201 |
| PATCH | `/api/v1/loans/:id/return` | Könyvpéldány visszavételének rögzítése | Admin | 200 |
| PATCH | `/api/v1/users/:id/role` | Felhasználó szerepkörének módosítása | Admin | 200 |
| DELETE | `/api/v1/users/:id` | Felhasználó logikai törlése | Admin | 204 |

Hibás kérés esetén a válasz egységes formátumú:

```json
{
  "error": {
    "code": "BOOK_NOT_FOUND",
    "message": "A keresett könyv nem található."
  }
}
```
