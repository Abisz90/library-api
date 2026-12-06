# Könyvtári kölcsönző API

REST API egy könyvtár katalógusának, példányainak és kölcsönzéseinek kezeléséhez.
Technológiák: Node.js, TypeScript, Express, TypeORM, PostgreSQL, Redis.

A tervezési dokumentáció: [docs/Tervezési dokumentáció.pdf](docs/Tervezési%20dokumentáció.pdf)

## Futtatás

1. Függőségek telepítése:
   ```bash
   npm install
   ```
2. Környezeti változók: másold le a `.env.example` fájlt `.env` néven, és töltsd ki.
3. Adatbázis és Redis indítása Dockerrel:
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
| PATCH | `/api/v1/books/:id` | Könyv adatainak részleges módosítása | Admin | 200 |
| DELETE | `/api/v1/books/:id` | Könyv logikai törlése | Admin | 204 |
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
