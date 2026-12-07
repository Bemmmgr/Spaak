import Image from "next/image";
import { cn } from "@/lib/utils";
import CategoryIcon from "./category-icon";
import { isOwnPhoto } from "@/lib/product-photos";

export { categoryOfPhoto, isOwnPhoto } from "@/lib/product-photos";

/**
 * Products still share one photo per category (under /images/categories/).
 * Until each product has its own packshot, show a neutral tile with the
 * category's icon instead of repeating the same photo across a whole grid.
 */
type ProductVisualProps = {
  src?: string;
  alt: string;
  /** Top-level category slug, picks the placeholder icon */
  categorySlug: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  iconClassName?: string;
};

const ProductVisual = ({ src, alt, categorySlug, sizes, priority, className, iconClassName }: ProductVisualProps) => (
  <div className={cn("relative flex items-center justify-center overflow-hidden rounded-2xl bg-photo", className)}>
    {isOwnPhoto(src) ? (
      <Image src={src!} alt={alt} fill sizes={sizes} priority={priority} className="object-contain p-[8%]" />
    ) : (
      <CategoryIcon slug={categorySlug} className={cn("size-12 text-muted-foreground", iconClassName)} />
    )}
  </div>
);

export default ProductVisual;
