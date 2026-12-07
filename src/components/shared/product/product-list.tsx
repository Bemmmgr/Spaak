import { Link } from "@/i18n/navigation";
import { Product } from "@/types";
import ProductCard from "./product-card";

// A titled row of product tiles, with an optional link to see more
const ProductList = ({
  data,
  title,
  action,
  badge,
}: {
  data: Product[];
  title: string;
  action?: { href: string; label: string };
  /** Shown beside the title, e.g. the offers countdown */
  badge?: React.ReactNode;
}) => (
  <section className="my-14">
    <div className="mb-5 flex items-end justify-between gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="h2-bold">{title}</h2>
        {badge}
      </div>
      {action && (
        <Link href={action.href} className="text-sm font-medium underline-offset-4 hover:underline">
          {action.label}
        </Link>
      )}
    </div>
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
      {data.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  </section>
);

export default ProductList;
