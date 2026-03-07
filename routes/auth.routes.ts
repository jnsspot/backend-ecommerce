import { Router } from "express";
import * as authController from "@/controllers/auth.controller";
import { authRateLimit } from "@/middleware/rateLimit.middleware";

const router = Router();

router.post("/register", authRateLimit, authController.register);
router.post("/login", authRateLimit, authController.login);
router.get("/verify-email", authController.verifyEmail);
router.post("/forgot-password", authRateLimit, authController.requestPasswordReset);
router.post("/reset-password", authController.resetPassword);
router.post("/refresh-token", authController.refreshToken);

export default router;
