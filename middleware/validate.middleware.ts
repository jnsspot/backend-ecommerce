import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.parse(req.body);
    (req as Request & { validatedBody: unknown }).validatedBody = parsed;
    next();
  };
}

export function validateQuery(schema: ZodSchema) {
  return (req: Request) => {
    return schema.parse(req.query);
  };
}
