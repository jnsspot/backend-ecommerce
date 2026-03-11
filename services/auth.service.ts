import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { UserModel } from "@/models/user.model";
import { VerificationTokenModel } from "@/models/verificationToken.model";
import { EmailService } from "@/services/email.service";
import { ConflictError, AuthError, NotFoundError } from "@/utils/errors";
import { signToken, signRefreshToken, verifyRefreshToken } from "@/lib/auth/jwt";
import { prisma } from "@/lib/db/prisma";
import type { RegisterInput } from "@/validators/auth.validator";

const userModel = new UserModel();
const verificationTokenModel = new VerificationTokenModel();
const emailService = new EmailService();

export class AuthService {
  async register(data: RegisterInput) {
    // Check if user already exists
    const existingUser = await userModel.findByEmail(data.email);
    if (existingUser) {
      throw new ConflictError("A user with this email already exists");
    }

    // Validate tenant exists
    const tenant = await prisma.tenant.findUnique({ where: { id: data.tenantId } });
    if (!tenant) {
      throw new NotFoundError("Tenant not found");
    }

    // Get default CUSTOMER role
    const customerRole = await prisma.role.findUnique({ where: { name: "CUSTOMER" } });
    if (!customerRole) {
      throw new NotFoundError("Default customer role not configured");
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, 12);

    // Create user
    const user = await userModel.create({
      tenant: { connect: { id: data.tenantId } },
      role: { connect: { id: customerRole.id } },
      email: data.email,
      passwordHash: hashedPassword,
      firstName: data.firstName,
      lastName: data.lastName,
    });

    // Generate verification token
    const token = randomUUID();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await verificationTokenModel.create({
      identifier: user.email,
      token,
      expires,
    });

    // Send verification email
    await emailService.sendEmailVerification(
      { email: user.email, name: `${user.firstName} ${user.lastName}` },
      token
    );

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      message: "Registration successful. Please verify your email.",
    };
  }

  async verifyEmail(token: string) {
    const verificationToken = await verificationTokenModel.findByToken(token);

    if (!verificationToken) {
      throw new NotFoundError("Invalid verification token");
    }

    if (verificationToken.expires < new Date()) {
      throw new AuthError("Verification token has expired");
    }

    // Update user isVerified
    const user = await userModel.findByEmail(verificationToken.identifier);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    await userModel.update(user.id, { isVerified: true });

    // Delete token
    await verificationTokenModel.delete(
      verificationToken.identifier,
      verificationToken.token
    );

    return { message: "Email verified successfully" };
  }

  async requestPasswordReset(email: string) {
    const user = await userModel.findByEmail(email);
    if (!user) {
      // Don't reveal whether user exists
      return { message: "If an account exists, a reset email has been sent" };
    }

    const token = randomUUID();
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await verificationTokenModel.create({
      identifier: user.email,
      token,
      expires,
    });

    await emailService.sendPasswordReset(
      { email: user.email, name: `${user.firstName} ${user.lastName}` },
      token
    );

    return { message: "If an account exists, a reset email has been sent" };
  }

  async resetPassword(token: string, newPassword: string) {
    const verificationToken = await verificationTokenModel.findByToken(token);

    if (!verificationToken) {
      throw new NotFoundError("Invalid reset token");
    }

    if (verificationToken.expires < new Date()) {
      throw new AuthError("Reset token has expired");
    }

    const user = await userModel.findByEmail(verificationToken.identifier);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await userModel.update(user.id, { passwordHash: hashedPassword });

    // Delete token
    await verificationTokenModel.delete(
      verificationToken.identifier,
      verificationToken.token
    );

    return { message: "Password reset successfully" };
  }

  async login(email: string, password: string) {
    const user = await userModel.findByEmail(email);
    if (!user || !user.passwordHash) {
      throw new AuthError("Invalid email or password");
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new AuthError("Invalid email or password");
    }

    if (user.status !== "ACTIVE") {
      throw new AuthError("Account is deactivated");
    }

    if (!user.isVerified) {
      throw new AuthError("Please verify your email before logging in");
    }

    const accessToken = signToken({
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role.name,
    });
    const refreshToken = signRefreshToken({ userId: user.id });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.name,
        tenantId: user.tenantId,
      },
    };
  }

  async refreshAccessToken(token: string) {
    let payload: { userId: string };
    try {
      payload = verifyRefreshToken(token);
    } catch {
      throw new AuthError("Invalid or expired refresh token");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { role: true },
    });

    if (!user || user.status !== "ACTIVE") {
      throw new AuthError("Account is deactivated");
    }

    const accessToken = signToken({
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role.name,
    });

    return { accessToken };
  }
}
