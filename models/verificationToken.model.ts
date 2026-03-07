import { prisma } from "@/lib/db/prisma";

export class VerificationTokenModel {
  findByToken(token: string) {
    return prisma.verificationToken.findUnique({ where: { token } });
  }

  create(data: { identifier: string; token: string; expires: Date }) {
    return prisma.verificationToken.create({ data });
  }

  delete(identifier: string, token: string) {
    return prisma.verificationToken.delete({
      where: { identifier_token: { identifier, token } },
    });
  }
}
