import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "@/utils/errors";
import { logger } from "@/lib/logger";
import { ApiResult } from "@/utils/apiResponse";

type AsyncRouteHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<ApiResult | void>;

export function asyncHandler(fn: AsyncRouteHandler) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await fn(req, res, next);
      if (result) {
        if (result.body === null) {
          res.status(result.status).send();
        } else {
          res.status(result.status).json(result.body);
        }
      }
    } catch (error) {
      next(error);
    }
  };
}

export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    error.issues.forEach((err) => {
      const path = err.path.join(".");
      if (!fieldErrors[path]) fieldErrors[path] = [];
      fieldErrors[path].push(err.message);
    });
    return res.status(422).json({ success: false, message: "Validation failed", errors: fieldErrors });
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ success: false, message: error.message });
  }

  logger.error(error, "Unhandled error");
  const message = process.env.NODE_ENV === "production" ? "Internal server error" : (error as Error).message;
  return res.status(500).json({ success: false, message });
}
