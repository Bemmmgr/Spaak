import { Metadata } from "next";
import Link from "next/link";
import { formatId } from "@/lib/utils";
import { deleteUser } from "@/lib/actions/user.actions";
import { listUsersForAdmin } from "@/lib/data/users";
import DeleteDialog from "@/components/shared/delete-dialog";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Pagination from "@/components/shared/pagination";
import { AdminEmpty, AdminPageHeader, AdminPanel, SearchFilter } from "@/components/admin/admin-page";

// get & display users
export const metadata: Metadata = {
  title: "Admin Users",
};

const AdminUserPage = async (props: {
  searchParams: Promise<{ page: string; query: string }>;
}) => {
  const { page = "1", query: searchText } = await props.searchParams;

  const users = await listUsersForAdmin({
    page: Number(page),
    query: searchText,
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Users"
        description={searchText ? <SearchFilter text={searchText} clearHref="/admin/users" /> : "Customer accounts and roles."}
      />

      <AdminPanel>
          {users.data.length === 0 ? (
            <AdminEmpty>No users found.</AdminEmpty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>
                    NAME
                  </TableHead>
                  <TableHead>
                    EMAIL
                  </TableHead>
                  <TableHead className="text-center">
                    ROLE
                  </TableHead>
                  <TableHead className="text-right">
                    ACTIONS
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {users.data.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="py-4">
                      <div className="flex min-w-56 items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold">
                          {user.name?.trim().charAt(0).toUpperCase() || "U"}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium leading-5">
                            {user.name || "Unnamed User"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatId(user.id)}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.email}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={user.role === "admin" ? "default" : "outline"}
                        className="capitalize"
                      >
                        {user.role}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/admin/users/${user.id}`}>Edit</Link>
                        </Button>

                        <DeleteDialog id={user.id} action={deleteUser} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
      </AdminPanel>

      {users.totalPages > 1 && (
        <Pagination page={Number(page) || 1} totalPages={users?.totalPages} />
      )}
    </div>
  );
};

export default AdminUserPage;
