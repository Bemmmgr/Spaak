/**
 * Products still share one photo per category (under /images/categories/).
 * Until each product has its own packshot, pages show a category icon instead.
 */
const SHARED_PHOTO = /^\/images\/categories\/([a-z-]+)\.jpg$/;

export const isOwnPhoto = (src: string | undefined) => Boolean(src) && !src!.startsWith("/images/categories/");

/** The category a shared category photo belongs to, e.g. "lights"; used where only the image path is stored (cart, orders). */
export const categoryOfPhoto = (src: string) => SHARED_PHOTO.exec(src)?.[1] ?? "";
