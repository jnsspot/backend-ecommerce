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
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      sellerId: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw new AuthError("Account is deactivated");
  }

  (req as Request & { user: typeof user }).user = user;
}

export function getUser(req: Request) {
  return (req as Request & { user: { id: string; email: string; name?: string | null; role: string; sellerId?: string | null; isActive: boolean } }).user;
}
