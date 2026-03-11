import { Request } from "express";

// Extend Express Request to include user context
declare module "express" {
  interface Request {
    user?: {
      id: string;
      tenantId: string;
      email: string;
      firstName: string;
      lastName: string;
      role: string;
      status: string;
    };
    validatedBody?: unknown;
  }
}

export type AuthenticatedUser = NonNullable<Request["user"]>;