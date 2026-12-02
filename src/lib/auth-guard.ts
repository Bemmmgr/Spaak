import "server-only";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export type SessionUser = { id: string; role: string; name?: string | null; email?: string | null };

/** Thrown when the caller is not signed in or lacks the role an operation needs. */
export class AuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthorizationError";
  }
}

/** The signed-in user, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) return null;
  return { id: user.id, role: user.role ?? "user", name: user.name, email: user.email };
}

/**
 * For Server Actions and data functions. Every exported Server Action is a
 * public endpoint, so each one checks the caller itself rather than relying
 * on the page that renders the button.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthorizationError("Please sign in to continue");
  return user;
}

export async function requireAdminUser(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new AuthorizationError("Only admins can do this");
  return user;
}

/** For admin pages: send everyone else to /unauthorized instead of showing an error. */
export async function requireAdmin() {
  const user = await getSessionUser();
  if (user?.role !== "admin") redirect("/unauthorized");
  return user;
}
