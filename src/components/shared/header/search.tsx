import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { listCategories } from "@/lib/data/catalog";
import { SearchIcon } from "lucide-react";

// search component
const Search = async () => {
  const categories = await listCategories();

  return (
    <form action="/search" method="GET">
      <div className="flex w-full max-w-xl items-center space-x-2">
        <Select name="category">
          <SelectTrigger className="w-40 lg:w-[180px]">
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent
            position="popper"
            side="bottom"
            align="start"
            sideOffset={4}
          >
            <SelectItem key="All" value="all">
              All
            </SelectItem>
            {categories.map((x) => (
              <SelectItem key={x.slug} value={x.slug}>
                {x.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          name="q"
          type="text"
          placeholder="Search..."
          className="w-40 lg:w-[300px]"
        />
        <Button>
          <SearchIcon />
        </Button>
      </div>
    </form>
  );
};

export default Search;
