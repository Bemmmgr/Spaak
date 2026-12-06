"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import ProductVisual, { isOwnPhoto } from "./product-visual";

// Product photos: one large view with thumbnails to switch it.
// Without photos of its own the product shows one tile with its category icon.
const ProductImages = ({ images, name, categorySlug }: { images: string[]; name: string; categorySlug: string }) => {
  const photos = images.filter(isOwnPhoto);
  const [current, setCurrent] = useState(0);

  if (photos.length === 0) {
    return <ProductVisual alt="" categorySlug={categorySlug} sizes="50vw" className="aspect-[4/3]" iconClassName="size-24" />;
  }

  return (
    <div className="space-y-3">
      <ProductVisual
        src={photos[current]}
        alt={name}
        categorySlug={categorySlug}
        sizes="(min-width: 768px) 55vw, 100vw"
        priority
        className="aspect-[4/3]"
      />
      {photos.length > 1 && (
        <div className="flex gap-3">
          {photos.map((photo, index) => (
            <button
              key={photo}
              type="button"
              onClick={() => setCurrent(index)}
              aria-pressed={current === index}
              aria-label={`${name} ${index + 1}/${photos.length}`}
              className={cn(
                "w-20 rounded-xl ring-offset-2 ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-ring",
                current === index && "ring-2 ring-foreground",
              )}
            >
              <ProductVisual src={photo} alt="" categorySlug={categorySlug} sizes="80px" className="aspect-square rounded-xl" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductImages;
