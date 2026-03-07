import Redis from "ioredis";
import { logger } from "@/lib/logger";

const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined;
};

export const redis =
  globalForRedis.redis ??
  new Redis(process.env.REDIS_URL!, {
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: 3,
    enableOfflineQueue: false,
  });

redis.on("error", (err) => logger.error({ err }, "Redis error"));

if (process.env.NODE_ENV !== "production") globalForRedis.redis = redis;
