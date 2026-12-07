import { AdminPageHeader, AdminPanel } from "@/components/admin/admin-page";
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
    <div className="max-w-xl space-y-6">
      <AdminPageHeader title="Edit user" />
      <AdminPanel className="p-6">
        <UpdateUserForm user={{ id: user.id, name: user.name, email: user.email, role: user.role }} />
      </AdminPanel>
    </div>
  );
};

export default AdminUserUpdatePage;
