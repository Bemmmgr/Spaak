"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setProductArchived } from "@/lib/actions/product.actions";

// Takes a product out of the shop, or puts it back
const ArchiveButton = ({ id, archived }: { id: string; archived: boolean }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      className="ml-2"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const response = await setProductArchived(id, !archived);
          if (response.success) toast.success(response.message);
          else toast.error(response.message);
          router.refresh();
        })
      }
    >
      {archived ? "Restore" : "Archive"}
    </Button>
  );
};

export default ArchiveButton;
