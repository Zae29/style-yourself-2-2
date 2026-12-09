import { badRequest } from "../utils/httpError.js";

/**
 * Validate req.body (or another part) with a zod schema and replace it with the parsed value.
 * With { partial: true }, only keys the client actually sent are kept, so schema defaults
 * never overwrite stored values during an update.
 */
export const validate = (schema, part = "body", { partial = false } = {}) => (req, _res, next) => {
  const input = req[part] ?? {};
  const result = schema.safeParse(input);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    const first = details[0];
    return next(badRequest(first.field ? `${first.field}: ${first.message}` : first.message, details));
  }
  let data = result.data;
  if (partial && data && typeof data === "object") {
    data = Object.fromEntries(Object.entries(data).filter(([k]) => Object.prototype.hasOwnProperty.call(input, k)));
  }
  if (part === "body") req.body = data;
  else req.valid = { ...(req.valid || {}), [part]: data };
  next();
};

export const validatePartial = (schema) => validate(schema.partial(), "body", { partial: true });
