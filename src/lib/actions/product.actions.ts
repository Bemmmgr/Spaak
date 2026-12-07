"use server";

import { assertNotLockedDemoAccount } from "@/lib/demo";
import { recordPriceChanges } from "../data/price-history";

import z from "zod";
import { prisma } from "@/db/prisma";
import { revalidatePath } from "next/cache";
import { insetProductsSchema, updateProductSchema } from "../validators";
import { formatError } from "../utils";
import { requireAdminUser } from "../auth-guard";
import { checkVariantOptions } from "../catalog";
import type { ProductInput } from "@/types";

// Admin mutations for products. Catalogue reads live in src/lib/data/catalog.ts.

/** Rejects variants that do not follow the category's option rules. */
async function assertVariantsFitCategory(product: ProductInput) {
  const category = await prisma.category.findUnique({
    where: { id: product.categoryId },
    select: { option1Label: true, option2Label: true, _count: { select: { children: true } } },
  });
  if (!category) throw new Error("Category not found");
  if (category._count.children > 0) throw new Error("Choose a subcategory");
  const problems = checkVariantOptions(category, product.variants);
  if (problems.length) throw new Error(problems.join(". "));
}

function productFields(product: ProductInput) {
  const { variants: _variants, specs: _specs, ...fields } = product;
  return fields;
}

// delete a product
export async function deleteProduct(id: string) {
  try {
    assertNotLockedDemoAccount(await requireAdminUser());

    const productExist = await prisma.product.findFirst({
      where: { id },
      select: { id: true, _count: { select: { orderItems: true } } },
    });

    if (!productExist) throw new Error("Product not found");
    // Order history must stay intact (the database also refuses this)
    if (productExist._count.orderItems > 0) {
      throw new Error("This product has been ordered and cannot be deleted. Archive it instead.");
    }

    await prisma.product.delete({ where: { id } });
    revalidatePath("/admin/products");

    return {
      success: true,
      message: "Product deleted successfully",
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// Take a product out of the shop, or put it back. Its page, order history
// and reviews stay; carts can no longer check it out.
export async function setProductArchived(id: string, archived: boolean) {
  try {
    assertNotLockedDemoAccount(await requireAdminUser());
    const product = await prisma.product.update({
      where: { id },
      data: { archivedAt: archived ? new Date() : null },
      select: { slug: true },
    });
    revalidatePath("/admin/products");
    revalidatePath(`/product/${product.slug}`);
    return { success: true, message: archived ? "Product archived" : "Product restored" };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// create a product with its variants and specs
export async function createProduct(data: z.input<typeof insetProductsSchema>) {
  try {
    assertNotLockedDemoAccount(await requireAdminUser());
    const product = insetProductsSchema.parse(data);
    await assertVariantsFitCategory(product);

    await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          ...productFields(product),
          variants: {
            create: product.variants.map(({ id: _id, ...variant }, position) => ({ ...variant, position })),
          },
          specs: { create: product.specs },
        },
      });
      // Start each variant's price history
      await recordPriceChanges(tx, created.id);
    });

    revalidatePath("/admin/products");

    return {
      success: true,
      message: "Product created successfully",
    };
  } catch (error) {
    return {
      success: false,
      message: formatError(error),
    };
  }
}

// update a product: variants are matched by id; variants left out are removed
// unless they have been ordered
export async function updateProduct(data: z.input<typeof updateProductSchema>) {
  try {
    assertNotLockedDemoAccount(await requireAdminUser());
    const product = updateProductSchema.parse(data);
    const productExist = await prisma.product.findFirst({
      where: { id: product.id },
      select: { id: true, variants: { select: { id: true, sku: true, _count: { select: { orderItems: true } } } } },
    });

    if (!productExist) throw new Error("Product not found");
    await assertVariantsFitCategory(product);

    const keptIds = new Set(product.variants.flatMap((v) => (v.id ? [v.id] : [])));
    const unknown = [...keptIds].filter((id) => !productExist.variants.some((v) => v.id === id));
    if (unknown.length) throw new Error("A variant does not belong to this product");
    const removed = productExist.variants.filter((v) => !keptIds.has(v.id));
    const ordered = removed.filter((v) => v._count.orderItems > 0);
    if (ordered.length) {
      throw new Error(`Variant ${ordered.map((v) => v.sku).join(", ")} has been ordered and cannot be removed. Set its stock to 0 instead.`);
    }

    const { id, ...rest } = product;
    await prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id }, data: productFields(rest as ProductInput) });
      if (removed.length) await tx.productVariant.deleteMany({ where: { id: { in: removed.map((v) => v.id) } } });
      for (const [position, { id: variantId, ...variant }] of product.variants.entries()) {
        if (variantId) await tx.productVariant.update({ where: { id: variantId }, data: { ...variant, position } });
        else await tx.productVariant.create({ data: { ...variant, position, productId: id } });
      }
      await tx.productSpec.deleteMany({ where: { productId: id } });
      if (product.specs.length) {
        await tx.productSpec.createMany({ data: product.specs.map((spec) => ({ ...spec, productId: id })), skipDuplicates: true });
      }
      // A changed price (product or variant) starts a new history entry; a
      // lower one shows as a reduction against the 30 days before
      await recordPriceChanges(tx, id);
    });

    revalidatePath("/admin/products");
    revalidatePath(`/product/${product.slug}`);

    return {
      success: true,
      message: "Product updated successfully",
    };
  } catch (error) {
    return {
      success: false,
      message: formatError(error),
    };
  }
}
