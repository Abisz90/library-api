import winston from "winston";

// Ezeknek a mezőknek az értéke soha nem kerülhet a naplóba (kis-nagybetűtől függetlenül).
const SENSITIVE_KEYS = [
  "password",
  "passwordhash",
  "token",
  "authorization",
  "jwt_secret",
  "smtp_pass",
];
const REDACTED = "[REJTETT]";

/**
 * Végigjárja a naplóbejegyzés kiegészítő adatait: az érzékeny mezőket kitakarja,
 * a hibaobjektumokat pedig olvasható formára alakítja (név, üzenet, kód, stack).
 */
function sanitize(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[...]";
  if (value instanceof Error) {
    const code = (value as { code?: unknown }).code;
    return {
      name: value.name,
      message: value.message,
      ...(code !== undefined && { code }),
      stack: value.stack,
    };
  }
  if (Array.isArray(value)) return value.map((item) => sanitize(item, depth + 1));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, val]) => [
        key,
        SENSITIVE_KEYS.includes(key.toLowerCase()) ? REDACTED : sanitize(val, depth + 1),
      ]),
    );
  }
  return value;
}

const redactSensitive = winston.format((info) => {
  for (const key of Object.keys(info)) {
    if (key === "level" || key === "message") continue;
    info[key] = SENSITIVE_KEYS.includes(key.toLowerCase())
      ? REDACTED
      : sanitize(info[key]);
  }
  return info;
});

const isProduction = process.env.NODE_ENV === "production";

// Fejlesztéskor olvasható, színes sorok; éles környezetben gépileg feldolgozható JSON.
const devFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    // A hiba stack-je külön sorokba kerül, a többi adat egy sorban JSON-ként.
    const error = meta.error as { stack?: string } | undefined;
    let stack = "";
    if (error && typeof error === "object" && error.stack) {
      const { stack: errorStack, ...errorRest } = error;
      stack = `\n${errorStack}`;
      meta.error = errorRest;
    }
    const extra = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "";
    return `${timestamp} ${level}: ${message}${extra}${stack}`;
  }),
);

export const logger = winston.createLogger({
  level: isProduction ? "info" : "debug",
  format: winston.format.combine(
    winston.format.timestamp(),
    redactSensitive(),
    isProduction ? winston.format.json() : devFormat,
  ),
  transports: [new winston.transports.Console()],
});
