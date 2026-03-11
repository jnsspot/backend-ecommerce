import { Request } from "express";
import { ForbiddenError, AuthError } from "@/utils/errors";

export function requireRole(...roles: string[]) {
  return async (req: Request) => {
    const user = req.user;

    if (!user) {
      throw new AuthError("Authentication required");
    }

    if (!roles.includes(user.role)) {
      throw new ForbiddenError(
        `Role ${user.role} does not have access to this resource`
      );
    }
  };
}

export function requireOwnerOrRole(
  getResourceOwnerId: (req: Request) => Promise<string | null>,
  ...roles: string[]
) {
  return async (req: Request) => {
    const user = req.user;

    if (!user) {
      throw new AuthError("Authentication required");
    }

    // Admin always has access
    if (user.role === "ADMIN") return;

    // Check if user has one of the required roles
    if (roles.includes(user.role)) return;

    // Check ownership
    const ownerId = await getResourceOwnerId(req);
    if (ownerId === user.id) return;

    throw new ForbiddenError("Access denied");
  };
}
