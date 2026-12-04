import en from "../../../messages/en.json";

// Schema and action messages meant for shoppers are message keys, translated
// where they are shown. English is the fallback, so the admin area and logs
// read normally.

const VALIDATION_PREFIX = "Validation.";

type Translate = (key: string, values?: Record<string, string | number>) => string;

/** Translates a schema message written as "Validation.<key>"; any other message is returned as it is. */
export function translateMessage(message: string, t?: Translate) {
  if (!message.startsWith(VALIDATION_PREFIX)) return message;
  const key = message.slice(VALIDATION_PREFIX.length);
  return t ? t(key) : ((en.Validation as Record<string, string>)[key] ?? message);
}

/** An error whose message is meant for the shopper. Carries a key under "Actions" and English text for logs and tests. */
export class ShopperError extends Error {
  constructor(
    readonly key: string,
    message: string,
    readonly values?: Record<string, string | number>,
  ) {
    super(message);
    this.name = "ShopperError";
  }
}
