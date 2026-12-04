import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import ProductPrice from "./product-price";
import { Product } from "@/types";
import Rating from "./rating";
import { priceRange, totalStock } from "@/lib/catalog";

// product card component
const ProductCard = ({ product }: { product: Product }) => {
  const t = useTranslations("Product");
  return (
    <Card>
      <CardHeader className="p-0 items-center">
        <Link href={`/product/${product.slug}`}>
          <Image
            src={product.images[0]}
            alt={product.name}
            height={300}
            width={300}
            priority={true}
          />
        </Link>
      </CardHeader>

      <CardContent className="p-4 grid gap-4">
        <div className="text-xs">{product.brand}</div>
        <Link href={`/product/${product.slug}`}>
          <h2 className="text-sm font-medium">{product.name}</h2>
        </Link>
        <div className="flex-between gap-4">
          <Rating value={Number(product.rating)} />
          {totalStock(product) > 0 ? (
            <div className="flex items-baseline gap-1">
              {priceRange(product).min !== priceRange(product).max && <span className="text-xs">{t("from")}</span>}
              <ProductPrice value={priceRange(product).min} />
            </div>
          ) : (
            <p className="text-destructive">{t("outOfStock")}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ProductCard;
