import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@prisma/client";

export class UserModel {
  findAll(args?: Prisma.UserFindManyArgs) {
    return prisma.user.findMany(args);
  }

  findById(id: string) {
    return prisma.user.findUnique({ where: { id }, include: { role: true } });
  }

  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email }, include: { role: true } });
  }

  create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data, include: { role: true } });
  }

  update(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id }, data, include: { role: true } });
  }

  softDelete(id: string) {
    return prisma.user.update({
      where: { id },
      data: { status: "INACTIVE", deleted_at: new Date() },
    });
  }

  count(where?: Prisma.UserWhereInput) {
    return prisma.user.count({ where });
  }
}
