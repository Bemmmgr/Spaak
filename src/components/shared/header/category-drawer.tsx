import { MenuIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { listCategories } from "@/lib/data/catalog";
import Link from "next/link";

// category drawer
const CategoryDrawer = async () => {
  const categories = await listCategories();

  return (
    <Drawer direction="left">
      <DrawerTrigger asChild>
        <Button variant="outline">
          <MenuIcon />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="h-full max-w-sm">
        <DrawerHeader>
          <DrawerTitle>Select a category</DrawerTitle>
          <div className="space-y-1">
            {categories.flatMap((parent) => [parent, ...parent.children]).map((x) => (
              <Button
                variant="ghost"
                className={x.children.length || categories.includes(x) ? "w-full justify-start font-medium" : "w-full justify-start pl-8"}
                key={x.slug}
                asChild
              >
                <DrawerClose asChild>
                  <Link href={`/search?category=${x.slug}`}>
                    {x.name} ({x.count})
                  </Link>
                </DrawerClose>
              </Button>
            ))}
          </div>
        </DrawerHeader>
      </DrawerContent>
    </Drawer>
  );
};

export default CategoryDrawer;
