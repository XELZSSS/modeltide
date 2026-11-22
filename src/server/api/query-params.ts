import { ValidationError } from "./errors";
import { validateQuery, type QuerySchema, type ValidatedQuery } from "./validation";
import { API_VERSION_PARAM, MAX_ID_CHARS } from "@/shared/config/api";

const UNKNOWN_PARAM_MAX_SHOWN = 5;

export function collectQueryParams(url: URL): Record<string, string | string[]> {
  const raw: Record<string, string | string[]> = Object.create(null) as Record<string, string | string[]>;
  url.searchParams.forEach((value, key) => {
    const existing = raw[key];
    if (existing === undefined) raw[key] = value;
    else if (Array.isArray(existing)) existing.push(value);
    else raw[key] = [existing, value];
  });
  return raw;
}

export function validateApiQuery<S extends QuerySchema>(
  rawParams: Record<string, string | string[]>,
  schema: S,
): ValidatedQuery<S> {
  const schemaKeys = new Set(Object.keys(schema));
  const version = rawParams[API_VERSION_PARAM];
  if (version !== undefined) {
    if (Array.isArray(version)) throw new ValidationError(`Query param "${API_VERSION_PARAM}" must not be repeated`);
    if (version.length > MAX_ID_CHARS) throw new ValidationError(`Query param "${API_VERSION_PARAM}" is too long`);
  }
  const unknownKeys = Object.keys(rawParams).filter((k) => !schemaKeys.has(k) && k !== API_VERSION_PARAM);
  if (unknownKeys.length > 0) {
    const shown = unknownKeys
      .slice(0, UNKNOWN_PARAM_MAX_SHOWN)
      .map((key) => key.replace(/\p{C}/gu, ""))
      .join(", ");
    throw new ValidationError(`Unknown query param(s): ${shown}`);
  }
  return validateQuery(rawParams, schema);
}
