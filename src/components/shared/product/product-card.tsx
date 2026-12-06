import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import ProductPrice from "./product-price";
import { Product } from "@/types";
import Rating from "./rating";
import { cardPrice, totalStock } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";
import SalePrice from "./sale-price";

// product card component
const ProductCard = ({ product }: { product: Product }) => {
  const t = useTranslations("Product");
  const price = cardPrice(product);
  return (
    <Card className="relative">
      {price.wasPrice && (
        <Badge className="absolute top-2 left-2 z-10" variant="destructive">
          {t("percentOff", { percent: price.percentOff })}
        </Badge>
      )}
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
            <div className="flex flex-col items-end">
              <div className="flex items-baseline gap-1">
                {price.min !== price.max && <span className="text-xs">{t("from")}</span>}
                <ProductPrice value={price.min} className={price.wasPrice ? "text-destructive" : undefined} />
              </div>
              {price.wasPrice && <SalePrice wasPrice={price.wasPrice} />}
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
