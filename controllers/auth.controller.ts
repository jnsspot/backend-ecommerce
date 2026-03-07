import { Request } from "express";
import { apiResponse } from "@/utils/apiResponse";
import { asyncHandler } from "@/utils/asyncHandler";
import { AuthService } from "@/services/auth.service";
import { loginSchema, registerSchema, verifyEmailSchema, requestPasswordResetSchema, resetPasswordSchema } from "@/validators/auth.validator";

const authService = new AuthService();

export const register = asyncHandler(async (req: Request) => {
  const data = registerSchema.parse(req.body);
  const result = await authService.register(data);
  return apiResponse.created(result);
});

export const login = asyncHandler(async (req: Request) => {
  const data = loginSchema.parse(req.body);
  const result = await authService.login(data.email, data.password);
  return apiResponse.success(result);
});

export const verifyEmail = asyncHandler(async (req: Request) => {
  const token = (req.query.token as string) || "";
  verifyEmailSchema.parse({ token });
  const result = await authService.verifyEmail(token);
  return apiResponse.success(result);
});

export const requestPasswordReset = asyncHandler(async (req: Request) => {
  const data = requestPasswordResetSchema.parse(req.body);
  const result = await authService.requestPasswordReset(data.email);
  return apiResponse.success(result);
});

export const resetPassword = asyncHandler(async (req: Request) => {
  const data = resetPasswordSchema.parse(req.body);
  const result = await authService.resetPassword(data.token, data.password);
  return apiResponse.success(result);
});

export const refreshToken = asyncHandler(async (req: Request) => {
  const { refreshToken: token } = req.body;
  if (!token) {
    return apiResponse.error("Refresh token required", 400);
  }
  const result = await authService.refreshAccessToken(token);
  return apiResponse.success(result);
});
