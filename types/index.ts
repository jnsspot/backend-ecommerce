import { Role } from "@prisma/client";
import { Request } from "express";

// Extend Express Request to include user context
declare module "express" {
  interface Request {
    user?: {
      id: string;
      email: string;
      name?: string | null;
      role: Role;
      sellerId?: string | null;
      isActive: boolean;
    };
    validatedBody?: unknown;
  }
}

export type AuthenticatedUser = NonNullable<Request["user"]>;