import { Role } from "@prisma/client";

const roleHierarchy: Record<Role, number> = {
  ADMIN: 4,
  SELLER: 3,
  STAFF: 2,
  CUSTOMER: 1,
};

export function canAccess(userRole: Role, requiredRoles: Role[]): boolean {
  return requiredRoles.includes(userRole);
}

export function isRoleAtLeast(userRole: Role, minRole: Role): boolean {
  return roleHierarchy[userRole] >= roleHierarchy[minRole];
}
