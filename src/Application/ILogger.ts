/**
 * Naplózó szerződése. Az Application réteg ezt az interfészt használja, a konstruktoron
 * keresztül kapja meg; a Winston-alapú megvalósítás az Infrastructure rétegben van (Logger.ts).
 */
export interface ILogger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}
