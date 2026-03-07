import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@prisma/client";

export class UserModel {
  findAll(args?: Prisma.UserFindManyArgs) {
    return prisma.user.findMany(args);
  }

  findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  }

  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data });
  }

  update(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id }, data });
  }

  delete(id: string) {
    return prisma.user.update({ where: { id }, data: { isActive: false } });
  }

  count(where?: Prisma.UserWhereInput) {
    return prisma.user.count({ where });
  }
}
