import { Request, Response, NextFunction } from "express";

export function validate(schema: { parse: (data: unknown) => unknown }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.parse(req.body);
    (req as Request & { validatedBody: unknown }).validatedBody = parsed;
    next();
  };
}

export function validateQuery(schema: { parse: (data: unknown) => unknown }) {
  return (req: Request) => {
    return schema.parse(req.query);
  };
}
