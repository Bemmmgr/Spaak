// contants
export const APP_NAME = "Spaak";
export const APP_DESCRIPTION = "Bike parts and accessories for Dutch city riding. A demo shop: no real orders are placed.";
export const SERVER_URL =
  process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3000";
export const LATEST_PRODUCTS_LIMIT =
  Number(process.env.LATEST_PRODUCTS_LIMIT) || 4;

export const CART_COOKIE = "sessionCartId";
export const CART_MAX_AGE = 60 * 60 * 24 * 30;
/** Dutch standard VAT rate in percent; prices include it */
export const STANDARD_VAT_RATE = 21;
/** Currency of all prices and payments (ISO 4217). */
export const CURRENCY = "EUR";
/** Standard delivery in the Netherlands, including VAT */
export const SHIPPING_PRICE = 3.5;
/** Orders from this amount ship free */
export const FREE_SHIPPING_MIN_PRICE = 30;

// An unpaid order holds its stock this long, then is cancelled
export const PAYMENT_WINDOW_MINUTES = 30;

// Statutory right of withdrawal (herroepingsrecht): through the 14th day
// after delivery
export const WITHDRAWAL_DAYS = 14;

// Optional reasons a customer can give, as at large Dutch webshops; asking
// is allowed, requiring an answer is not
export const WITHDRAWAL_REASONS = ["CHANGED_MIND", "DOES_NOT_FIT", "DAMAGED", "WRONG_ITEM", "OTHER"] as const;

// Where withdrawn goods go back to. Fictional: Spaak is a demo shop.
export const RETURN_ADDRESS = "Spaak Retouren, Retourstraat 1, 1234 AB Voorbeeldstad, Nederland";

// Parcel carriers an admin can choose when shipping an order
export const CARRIERS = ["PostNL", "DHL", "DPD", "UPS", "GLS"] as const;

export const signInDefaultValue = {
  email: "",
  password: "",
};

export const signUpDefaultValue = {
  name: "",
  email: "",
  password: "",
  confirmpassword: "",
};

// Payment ids of the generated demo orders start with this. Those orders
// were never paid through Stripe or PayPal, so refunding them is recorded
// without calling a provider.
export const DEMO_PAYMENT_PREFIX = "demo_";

// A variant at or below this stock shows "only N left" and in the admin's low-stock list
export const LOW_STOCK_THRESHOLD = 5;

// Saved addresses per customer
export const MAX_ADDRESSES = 10;

export const shippingAddressDefaultValues = {
  fullName: "",
  streetAddress: "",
  city: "",
  postalCode: "",
  country: "",
};

// Stripe covers iDEAL | Wero and cards; cash on delivery is not offered
export const PAYMENT_METHODS = ["Stripe", "PayPal"];
export const DEFAULT_PAYMENT_METHOD = "Stripe";

// get my orders action
export const PAGE_SIZE = Number(process.env.PAGE_SIZE) || 8;

export const productDefaultValues = {
  name: "",
  slug: "",
  categoryId: "",
  images: [],
  brand: "",
  description: "",
  price: "0",
  isFeatured: false,
  banner: null,
  variants: [{ sku: "", option1: "", option2: "", price: null, stock: 0 }],
  specs: [],
};

export const USER_ROLES = process.env.USER_ROLES
  ? process.env.USER_ROLES.split(", ")
  : ["admin", "user"];

export const reviewFormDefaultValues = {
  title: "",
  description: "",
  rating: 0,
};

export const SENDER_EMAIL = process.env.SENDER_EMAIL || "onboarding@resend.dev";
