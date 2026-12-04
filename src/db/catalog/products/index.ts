import type { CatalogProduct } from "../types";
import { bagsBaskets } from "./bags-baskets";
import { bellsMirrors } from "./bells-mirrors";
import { childSeats } from "./child-seats";
import { helmetsRainwear } from "./helmets-rainwear";
import { lights } from "./lights";
import { locks } from "./locks";
import { mudguardsStands } from "./mudguards-stands";
import { parts } from "./parts";
import { pumpsTools } from "./pumps-tools";
import { tyresTubes } from "./tyres-tubes";

// Brands and model names are real; prices are this shop's own and images are
// generic photos. The shop is a demo and not affiliated with any brand.
export const products: CatalogProduct[] = [
  ...parts,
  ...lights,
  ...locks,
  ...tyresTubes,
  ...bagsBaskets,
  ...childSeats,
  ...pumpsTools,
  ...mudguardsStands,
  ...bellsMirrors,
  ...helmetsRainwear,
];
