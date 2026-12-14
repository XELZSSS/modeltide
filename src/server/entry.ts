import type { Env } from "./api/context";
import { handleApiRoute } from "./api/router";
import { methodNotAllowedResponse, notFoundResponse, stripBodyForHead } from "./api/responses";
import { SOURCES } from "./core/registry";

type RouteEntry = (typeof SOURCES)[number];

const ROUTES = new Map<string, RouteEntry>(SOURCES.map((source) => [source.path, source]));

function normalizePathname(pathname: string): string {
  if (pathname.length <= 1) return pathname;
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

interface PagesFunctionContext {
  request: Request;
  env: Env;
  waitUntil?: (work: Promise<unknown>) => void;
}

export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const route = ROUTES.get(normalizePathname(url.pathname));
  if (!route) {
    const missing = notFoundResponse();
    return request.method === "HEAD" ? stripBodyForHead(missing) : missing;
  }
  if (request.method !== "GET" && request.method !== "HEAD") return methodNotAllowedResponse();
  const waitUntil = context.waitUntil;
  const hooks = waitUntil === undefined ? undefined : { onDetach: (work: Promise<unknown>) => waitUntil(work) };
  return handleApiRoute(request, env, url, route, hooks);
}
