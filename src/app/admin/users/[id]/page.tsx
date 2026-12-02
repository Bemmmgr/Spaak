import { Metadata } from "next";
import { notFound } from "next/navigation";
import UpdateUserForm from "./update-user-form";
import { getUserForAdmin } from "@/lib/data/users";

export const metadata: Metadata = {
  title: "Update User",
};

// user edit page
const AdminUserUpdatePage = async (props: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await props.params;
  const user = await getUserForAdmin(id);

  if (!user) notFound();

  return (
    <div className="space-y-8 max-w-lg mx-auto">
      <h1 className="h2-bold">Update User</h1>
      <UpdateUserForm user={{ id: user.id, name: user.name, email: user.email, role: user.role }} />
    </div>
  );
};

export default AdminUserUpdatePage;
