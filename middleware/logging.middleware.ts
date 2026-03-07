import { Request, Response, NextFunction } from "express";
import { logger } from "@/lib/logger";

export function loggingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  const method = req.method;
  const url = req.originalUrl;

  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info({ method, url, status: res.statusCode, duration }, "Request completed");
  });

  res.on("error", (error) => {
    const duration = Date.now() - start;
    logger.error({ method, url, duration, error: error.message }, "Request failed");
  });

  next();
}
