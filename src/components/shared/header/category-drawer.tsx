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
import { Link } from "@/i18n/navigation";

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
            {categories
              .flatMap((parent) => [
                { ...parent, href: `/category/${parent.slug}`, top: true },
                ...parent.children.map((child) => ({ ...child, href: `/category/${parent.slug}/${child.slug}`, top: false })),
              ])
              .map((x) => (
                <Button variant="ghost" className={x.top ? "w-full justify-start font-medium" : "w-full justify-start pl-8"} key={x.href} asChild>
                  <DrawerClose asChild>
                    <Link href={x.href}>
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
