import en from "../../messages/en.json";

// Server-side next-intl for tests: English messages with {placeholder} values.
type Tree = { [key: string]: string | Tree };

function lookup(namespace: string | undefined, key: string): string {
  const path = [...(namespace ? namespace.split(".") : []), ...key.split(".")];
  let node: string | Tree = en as Tree;
  for (const part of path) {
    if (typeof node !== "object" || !(part in node)) return key;
    node = node[part];
  }
  return typeof node === "string" ? node : key;
}

export async function getTranslations(namespace?: string) {
  const t = (key: string, values: Record<string, string | number> = {}) =>
    lookup(namespace, key).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`));
  t.has = (key: string) => lookup(namespace, key) !== key;
  return t;
}

export async function getLocale() {
  return "en";
}
