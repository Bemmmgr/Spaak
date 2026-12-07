import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Product } from "@/types";
import { cardPrice, totalStock } from "@/lib/catalog";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { LOCALE_TAGS, type SiteLocale } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import ProductPrice from "./product-price";
import SalePrice from "./sale-price";
import ProductVisual from "./product-visual";

// Product tile: photo (or category icon), brand, name, rating, stock and price.
// The name link stretches over the whole tile, so the tile is one tab stop.
const ProductCard = ({ product, priority = false }: { product: Product; priority?: boolean }) => {
  const t = useTranslations("Product");
  const tr = useTranslations("Reviews");
  const locale = useLocale() as SiteLocale;
  const price = cardPrice(product);
  const stock = totalStock(product);
  const rating = Number(product.rating);
  const ratingText = new Intl.NumberFormat(LOCALE_TAGS[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(rating);
  const topCategory = product.category.parent?.slug ?? product.category.slug;

  return (
    <article className="relative flex flex-col gap-1">
      <ProductVisual
        src={product.images[0]}
        alt=""
        categorySlug={topCategory}
        sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
        priority={priority}
        className="mb-2 aspect-square"
      />
      {price.wasPrice && (
        <Badge variant="tag" className="absolute top-3 left-3">
          {t("percentOff", { percent: price.percentOff })}
        </Badge>
      )}

      <span className="text-xs tracking-wider text-muted-foreground uppercase">{product.brand}</span>
      <h3 className="text-[15px] leading-snug font-medium">
        <Link href={`/product/${product.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-foreground">
          {product.name}
        </Link>
      </h3>

      <p className="text-[13px] text-muted-foreground">
        {product.numReviews > 0 && (
          <>
            <span className="sr-only">
              {tr("stars", { rating: ratingText })}, {t("reviews", { count: product.numReviews })}.{" "}
            </span>
            <span aria-hidden>
              ★ {ratingText} ({product.numReviews}) ·{" "}
            </span>
          </>
        )}
        {stock === 0 ? t("outOfStock") : stock <= LOW_STOCK_THRESHOLD ? t("onlyLeft", { count: stock }) : t("inStock")}
      </p>

      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        {price.min !== price.max && <span className="text-sm text-muted-foreground">{t("from")}</span>}
        <ProductPrice value={price.min} sale={Boolean(price.wasPrice)} />
        {price.wasPrice && <SalePrice wasPrice={price.wasPrice} />}
      </div>
    </article>
  );
};

export default ProductCard;
