import type { CatalogProduct } from "../types";
import { parts } from "./parts";
import { starter } from "./starter";

// Brands and model names are real; prices are this shop's own and images are
// generic photos. The shop is a demo and not affiliated with any brand.
export const products: CatalogProduct[] = [...parts, ...starter];
