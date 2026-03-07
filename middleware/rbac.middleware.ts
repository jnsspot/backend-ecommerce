import { Request } from "express";
import { Role } from "@prisma/client";
import { ForbiddenError, AuthError } from "@/utils/errors";

interface UserContext {
  id: string;
  email: string;
  role: Role;
  sellerId?: string | null;
}

export function requireRole(...roles: Role[]) {
  return async (req: Request) => {
    const user = (req as Request & { user?: UserContext }).user;

    if (!user) {
      throw new AuthError("Authentication required");
    }

    if (!roles.includes(user.role)) {
      throw new ForbiddenError(
        `Role ${user.role} does not have access to this resource`
      );
    }

    // STAFF scope check: verify sellerId matches resource
    if (user.role === Role.STAFF && !user.sellerId) {
      throw new ForbiddenError("Staff user must be associated with a seller");
    }
  };
}

export function requireOwnerOrRole(
  getResourceOwnerId: (req: Request) => Promise<string | null>,
  ...roles: Role[]
) {
  return async (req: Request) => {
    const user = (req as Request & { user?: UserContext }).user;

    if (!user) {
      throw new AuthError("Authentication required");
    }

    // Admin always has access
    if (user.role === Role.ADMIN) return;

    // Check if user has one of the required roles
    if (roles.includes(user.role)) return;

    // Check ownership
    const ownerId = await getResourceOwnerId(req);
    if (ownerId === user.id) return;

    throw new ForbiddenError("Access denied");
  };
}

export function requireSellerScope(
  getResourceSellerId: (req: Request) => Promise<string | null>
) {
  return async (req: Request) => {
    const user = (req as Request & { user?: UserContext }).user;

    if (!user) {
      throw new AuthError("Authentication required");
    }

    if (user.role === Role.ADMIN) return;

    const resourceSellerId = await getResourceSellerId(req);

    if (user.role === Role.SELLER && user.id === resourceSellerId) return;

    if (
      user.role === Role.STAFF &&
      user.sellerId === resourceSellerId
    )
      return;

    throw new ForbiddenError("Access denied to this seller resource");
  };
}
