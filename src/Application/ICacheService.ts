/**
 * Gyorsítótár szerződése. Az Application réteg ezt az interfészt használja,
 * a Redis-es megvalósítás az Infrastructure rétegben van (RedisCacheService).
 * Ha a cache nem elérhető, a get null-t ad, a set és a delete pedig nem csinál semmit,
 * így az alkalmazás cache nélkül, közvetlenül az adatbázisból tovább működik.
 */
export interface ICacheService {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
}
