const roleHierarchy: Record<string, number> = {
  ADMIN: 4,
  SELLER: 3,
  STAFF: 2,
  CUSTOMER: 1,
};

export function canAccess(userRole: string, requiredRoles: string[]): boolean {
  return requiredRoles.includes(userRole);
}

export function isRoleAtLeast(userRole: string, minRole: string): boolean {
  return (roleHierarchy[userRole] ?? 0) >= (roleHierarchy[minRole] ?? 0);
}
