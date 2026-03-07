import { Request, Response, NextFunction } from "express";
import { redis } from "@/lib/db/redis";
import { RateLimitError } from "@/utils/errors";

interface RateLimitConfig {
  maxRequests: number;
  windowSeconds: number;
}

const defaultConfig: RateLimitConfig = {
  maxRequests: Number(process.env.RATE_LIMIT_MAX) || 100,
  windowSeconds: Number(process.env.RATE_LIMIT_WINDOW) || 60,
};

const authConfig: RateLimitConfig = {
  maxRequests: 10,
  windowSeconds: 60,
};

export function rateLimit(config?: Partial<RateLimitConfig>) {
  const { maxRequests, windowSeconds } = { ...defaultConfig, ...config };

  return async (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      (req.headers["x-real-ip"] as string) ||
      req.socket.remoteAddress ||
      "unknown";

    const endpoint = req.path;
    const key = `rate_limit:${ip}:${endpoint}`;

    try {
      const current = await redis.incr(key);

      if (current === 1) {
        await redis.expire(key, windowSeconds);
      }

      if (current > maxRequests) {
        const ttl = await redis.ttl(key);
        return next(new RateLimitError(`Too many requests. Try again in ${ttl} seconds.`));
      }
    } catch (error) {
      if (error instanceof RateLimitError) return next(error);
      // If Redis is down, allow the request
    }
    next();
  };
}

export const authRateLimit = rateLimit(authConfig);
export const defaultRateLimit = rateLimit();
