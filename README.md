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

## Adatbázis-séma

Fejlesztés közben a TypeORM `synchronize` beállítása be van kapcsolva, így az adatbázis
táblái automatikusan az entitásokhoz igazodnak (`NODE_ENV=production` esetén kikapcsol).

**Éles környezetben ez nem használható**, mert adatvesztést okozhat. Ott a sémaváltozásokat
TypeORM migrációkkal kellene kezelni.

## Végpontok (jelenlegi állapot)

| Metódus | URL | Leírás | Sikeres státusz |
|---------|-----|--------|-----------------|
| GET | `/api/v1/books` | Könyvek listázása | 200 |
| GET | `/api/v1/books/:id` | Egy könyv adatai | 200 |
| POST | `/api/v1/books` | Új könyv és példányainak felvétele | 201 |
| PATCH | `/api/v1/books/:id` | Könyv adatainak részleges módosítása | 200 |
| DELETE | `/api/v1/books/:id` | Könyv logikai törlése | 204 |

Hibás kérés esetén a válasz egységes formátumú:

```json
{
  "error": {
    "code": "BOOK_NOT_FOUND",
    "message": "A keresett könyv nem található."
  }
}
```
