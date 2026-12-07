import { auth } from "@/auth";
import { isLockedDemoAccount } from "@/lib/demo";
import { UploadThingError } from "uploadthing/server";
import { createUploadthing, type FileRouter } from "uploadthing/next";

// Product image uploads for the admin product form
const f = createUploadthing();

export const ourFileRouter = {
  imageUploader: f({
    image: { maxFileSize: "4MB" },
  })
    .middleware(async () => {
      const session = await auth();

      // Only admins add product images, and not from the shared demo account
      if (!session?.user?.id || session.user.role !== "admin") throw new UploadThingError("Unauthorized");
      if (isLockedDemoAccount(session.user)) throw new UploadThingError("Uploads are switched off for the shared demo account");

      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata }) => {
      return { uploadedBy: metadata.userId };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
