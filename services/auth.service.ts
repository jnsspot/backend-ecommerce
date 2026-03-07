import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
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

    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, 12);

    // Create user
    const user = await userModel.create({
      email: data.email,
      password: hashedPassword,
      name: data.name,
    });

    // Generate verification token
    const token = uuidv4();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await verificationTokenModel.create({
      identifier: user.email,
      token,
      expires,
    });

    // Send verification email
    await emailService.sendEmailVerification(
      { email: user.email, name: user.name || "User" },
      token
    );

    return {
      id: user.id,
      email: user.email,
      name: user.name,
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

    // Update user emailVerified
    const user = await userModel.findByEmail(verificationToken.identifier);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    await userModel.update(user.id, { emailVerified: new Date() });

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

    const token = uuidv4();
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await verificationTokenModel.create({
      identifier: user.email,
      token,
      expires,
    });

    await emailService.sendPasswordReset(
      { email: user.email, name: user.name || "User" },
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
    await userModel.update(user.id, { password: hashedPassword });

    // Delete token
    await verificationTokenModel.delete(
      verificationToken.identifier,
      verificationToken.token
    );

    return { message: "Password reset successfully" };
  }

  async login(email: string, password: string) {
    const user = await userModel.findByEmail(email);
    if (!user || !user.password) {
      throw new AuthError("Invalid email or password");
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      throw new AuthError("Invalid email or password");
    }

    if (!user.isActive) {
      throw new AuthError("Account is deactivated");
    }

    if (!user.emailVerified) {
      throw new AuthError("Please verify your email before logging in");
    }

    const accessToken = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      sellerId: user.sellerId,
    });
    const refreshToken = signRefreshToken({ userId: user.id });

    return {
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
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
      select: { id: true, email: true, role: true, sellerId: true, isActive: true },
    });

    if (!user || !user.isActive) {
      throw new AuthError("Account is deactivated");
    }

    const accessToken = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      sellerId: user.sellerId,
    });

    return { accessToken };
  }
}
