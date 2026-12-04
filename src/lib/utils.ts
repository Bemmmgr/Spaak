import { clsx, type ClassValue } from "clsx";
import { CURRENCY } from "./constants";
import { translateMessage } from "./i18n/messages";
import { twMerge } from "tailwind-merge";
import qs from "query-string";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// convert prisma object to a regular JS object
export function converToPlainObject<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

// format number with decimal places
export function formatNumberWithDecimal(num: number): string {
  const [int, decimal] = num.toString().split(".");

  return decimal ? `${int}.${decimal.padEnd(2, "0")}` : `${int}.00`;
}

// sign up error handling
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function formatError(error: any, translate: (message: string) => string = (message) => translateMessage(message)) {
  if (error.name === "ZodError") {
    // Zod 4 lists problems in `issues` (the old `errors` property is gone,
    // which made this branch throw instead of returning a message)
    return (error.issues as { message: string }[]).map((issue) => translate(issue.message)).join(". ");
  } else if (
    error.name === "PrismaClientKnownRequestError" &&
    error.code === "P2002"
  ) {
    const field = error.meta?.target ? error.meta.target[0] : "Field";
    return `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
  } else {
    return typeof error.message === "string"
      ? error.message
      : JSON.stringify(error.message);
  }
}

// round number to 2 decimal places
export function round2(value: number | string) {
  if (typeof value === "number") {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  } else if (typeof value === "string") {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  } else {
    throw new Error("value is not a number or string");
  }
}

/** Display locale per site language; English uses Irish conventions (euro, day-first dates). */
export const LOCALE_TAGS = { nl: "nl-NL", en: "en-IE" } as const;
export type SiteLocale = keyof typeof LOCALE_TAGS;

/** A price in euros, formatted for the site language: "€ 12,95" in Dutch, "€12.95" in English. */
export function formatCurrency(amount: number | string | null, locale: SiteLocale = "nl") {
  if (amount === null || Number.isNaN(Number(amount))) return "–";
  return new Intl.NumberFormat(LOCALE_TAGS[locale], { style: "currency", currency: CURRENCY }).format(Number(amount));
}

// Format number with thousands separators.
const NUMBER_FORMATTER = new Intl.NumberFormat("en-US");

export function formatNumber(number: number) {
  return NUMBER_FORMATTER.format(number);
}

// order utility funcs
// shorten UUID
export function formatId(id: string) {
  return `..${id.substring(id.length - 6)}`;
}

// Dates and times in Dutch time, 24-hour clock
export const formatDateTime = (date: Date | string, locale: SiteLocale = "nl") => {
  const tag = LOCALE_TAGS[locale];
  const base = { timeZone: "Europe/Amsterdam" } as const;
  const value = new Date(date);
  return {
    dateTime: value.toLocaleString(tag, { ...base, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }),
    dateOnly: value.toLocaleString(tag, { ...base, weekday: "short", day: "numeric", month: "short", year: "numeric" }),
    timeOnly: value.toLocaleString(tag, { ...base, hour: "2-digit", minute: "2-digit" }),
  };
};

// Form pagination/filter links from the current query string - 089
export function formUrlQuery({
  params,
  key,
  value,
}: {
  params: string;
  key: string;
  value: string | null;
}) {
  // const query = new URLSearchParams(params);
  const query = qs.parse(params);

  query[key] = value;

  return qs.stringifyUrl(
    {
      // pathname: /user/orders
      url: window.location.pathname,
      query, // ?page=2
    },
    {
      skipNull: true,
    },
  );
}
