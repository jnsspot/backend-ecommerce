import { Request } from "express";

// Extend Express Request to include user context
declare module "express" {
  interface Request {
    user?: {
      id: string;
      tenant_id: string;
      email: string;
      first_name: string;
      last_name: string;
      role: string;
      status: string;
    };
    validatedBody?: unknown;
  }
}

export type AuthenticatedUser = NonNullable<Request["user"]>;