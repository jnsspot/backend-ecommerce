import { Request } from "express";
import { verifyToken } from "@/lib/auth/jwt";
import { AuthError } from "@/utils/errors";
import { prisma } from "@/lib/db/prisma";

export async function authMiddleware(req: Request): Promise<void> {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    throw new AuthError("Authentication required");
  }

  let payload: ReturnType<typeof verifyToken>;
  try {
    payload = verifyToken(token);
  } catch {
    throw new AuthError("Invalid or expired token");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.user_id },
    include: { role: true },
  });

  if (!user || user.status !== "ACTIVE") {
    throw new AuthError("Account is deactivated");
  }

  req.user = {
    id: user.id,
    tenant_id: user.tenant_id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    role: user.role.name,
    status: user.status,
  };
}

export function getUser(req: Request) {
  return req.user!;
}
