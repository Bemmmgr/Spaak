"use server";

import { shopperMessages } from "@/lib/i18n/action-messages";
import { ShopperError } from "@/lib/i18n/messages";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import type { CartItem } from "@/types";
import { auth } from "@/auth";
import { prisma } from "@/db/prisma";
import { cartItemSchema, insertCartSchema } from "../validators";
import { converToPlainObject, formatError } from "../utils";

import { CART_COOKIE, CART_MAX_AGE } from "../constants";
import { calcPrice, cartLine } from "../pricing";
import { z } from "zod";

type CartRow = NonNullable<Awaited<ReturnType<typeof prisma.cart.findFirst>>>;
type ParsedCartRow = Omit<CartRow, "items"> & { items: CartItem[] };

const addItemSchema = z.object({
  variantId: z.string().min(1, "Choose an option"),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
});

/** The variant with the product fields a cart line needs. */
function findVariant(variantId: string) {
  return prisma.productVariant.findUnique({
    where: { id: variantId },
    include: {
      product: { select: { name: true, slug: true, images: true, price: true, vatRate: true, archivedAt: true } },
      priceHistory: { select: { price: true, effectiveFrom: true } },
    },
  });
}

// add to cart: only the variant and quantity come from the browser; name,
// image and price are taken from the catalogue
export async function addItemToCart(data: { variantId: string; quantity: number }) {
  const m = await shopperMessages();
  try {
    const item = addItemSchema.parse({ variantId: data.variantId, quantity: data.quantity });

    const { sessionCartId, userId } = await getCartContext({
      createCartCookie: true,
    });

    if (!sessionCartId) {
      throw new ShopperError("cartUnavailable", "Cart session not found");
    }

    const variant = await findVariant(item.variantId);
    // Archived products stay visible on their page but cannot be bought
    if (!variant || variant.product.archivedAt) throw new ShopperError("productNotFound", "Product not found");

    // get Cart, merging an anonymous cart into the user cart when needed
    const cart = await getCurrentCart(sessionCartId, userId);
    const existingItem = cart?.items.find(
      (cartItem) => cartItem.variantId === item.variantId,
    );

    const requestedQuantity = (existingItem?.quantity || 0) + item.quantity;

    if (variant.stock < requestedQuantity) {
      throw new ShopperError("notEnoughStock", "Not enough stock");
    }

    const line = cartLine(variant, requestedQuantity);
    const items = cart
      ? existingItem
        ? cart.items.map((cartItem) =>
            cartItem.variantId === item.variantId ? line : cartItem,
          )
        : [...cart.items, line]
      : [line];

    if (cart) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: {
          items,
          ...calcPrice(items),
        },
      });
    } else {
      const newCart = insertCartSchema.parse({
        userId,
        items,
        sessionCartId,
        ...calcPrice(items),
      });

      await prisma.cart.create({
        data: newCart,
      });
    }

    revalidatePath("/cart");
    revalidatePath(`/product/${variant.product.slug}`);

    return {
      success: true,
      message: m.t(existingItem ? "cartUpdated" : "cartAdded", { name: variant.product.name }),
    };
  } catch (error) {
    return {
      success: false,
      message: m.error(error),
    };
  }
}

export async function getMyCart() {
  const { sessionCartId, userId } = await getCartContext();

  // A signed-in user on a new browser has no cart cookie yet but may have a saved cart
  if (!sessionCartId && !userId) return undefined;

  const cart = await getCurrentCart(sessionCartId ?? "", userId);

  if (!cart) return undefined;

  // convert decimals and return
  return converToPlainObject({
    ...cart,
    itemsPrice: cart.itemsPrice.toString(),
    totalPrice: cart.totalPrice.toString(),
    shippingPrice: cart.shippingPrice.toString(),
    taxPrice: cart.taxPrice.toString(),
  });
}

async function getCartContext({
  createCartCookie = false,
}: {
  createCartCookie?: boolean;
} = {}) {
  const cookieStore = await cookies();
  let sessionCartId = cookieStore.get(CART_COOKIE)?.value;

  if (!sessionCartId && createCartCookie) {
    sessionCartId = crypto.randomUUID();
    cookieStore.set(CART_COOKIE, sessionCartId, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: CART_MAX_AGE,
    });
  }

  const session = await auth();
  const user = session?.user as { id?: string } | undefined;

  return {
    sessionCartId,
    userId: user?.id,
  };
}

async function getCurrentCart(
  sessionCartId: string,
  userId?: string,
): Promise<ParsedCartRow | undefined> {
  // TODO: Add Cart unique constraints, then replace findFirst with findUnique/upsert.
  const anonymousCart = await prisma.cart.findFirst({
    where: {
      sessionCartId,
      userId: null,
    },
  });

  if (!userId) {
    return anonymousCart ? parseCart(anonymousCart) : undefined;
  }

  const userCart = await prisma.cart.findFirst({
    where: { userId },
  });

  if (!anonymousCart) {
    return userCart ? parseCart(userCart) : undefined;
  }

  if (!userCart) {
    const connectedCart = await prisma.cart.update({
      where: { id: anonymousCart.id },
      data: { userId },
    });

    return parseCart(connectedCart);
  }

  // TODO: Validate merged quantities against product stock when merge rules are finalized.
  const mergedItems = mergeCartItems(
    parseCart(userCart).items,
    parseCart(anonymousCart).items,
  );

  const updatedUserCart = await prisma.cart.update({
    where: { id: userCart.id },
    data: {
      items: mergedItems,
      ...calcPrice(mergedItems),
      couponCode: userCart.couponCode ?? anonymousCart.couponCode,
    },
  });

  await prisma.cart.delete({
    where: { id: anonymousCart.id },
  });

  return parseCart(updatedUserCart);
}

function parseCart(cart: CartRow): ParsedCartRow {
  return {
    ...cart,
    items: cart.items.map((item) => cartItemSchema.parse(item)),
  };
}

function mergeCartItems(currentItems: CartItem[], incomingItems: CartItem[]) {
  const mergedItems = currentItems.map((item) => ({ ...item }));

  for (const incomingItem of incomingItems) {
    const existingItem = mergedItems.find(
      (item) => item.variantId === incomingItem.variantId,
    );

    if (existingItem) {
      existingItem.quantity += incomingItem.quantity;
    } else {
      mergedItems.push({ ...incomingItem });
    }
  }

  return mergedItems;
}

// remove cart action
export async function removeItemFromCart(variantId: string) {
  const m = await shopperMessages();
  try {
    const { sessionCartId, userId } = await getCartContext();

    if (!sessionCartId) throw new ShopperError("cartUnavailable", "Cart session not found");

    const cart = await getCurrentCart(sessionCartId, userId);
    if (!cart) throw new ShopperError("cartUnavailable", "Cart not found");

    // check for item
    const item = cart.items.find((x) => x.variantId === variantId);
    if (!item) throw new ShopperError("itemNotInCart", "Item not found in cart");

    const items =
      item.quantity === 1
        ? cart.items.filter((x) => x.variantId !== variantId)
        : cart.items.map((x) =>
            x.variantId === variantId ? { ...x, quantity: x.quantity - 1 } : x,
          );

    if (items.length === 0) {
      await prisma.cart.delete({
        where: { id: cart.id },
      });
    } else {
      await prisma.cart.update({
        where: { id: cart.id },
        data: {
          items,
          ...calcPrice(items),
        },
      });
    }

    revalidatePath("/cart");

    return {
      success: true,
      message: m.t("cartRemoved", { name: item.name }),
    };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}
