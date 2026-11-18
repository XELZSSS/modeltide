import { listDir, type GuardContext, type GuardRule } from "./context.ts";

/**
 * Pages parses `public/_headers`, `public/_redirects` and `public/_routes.json` itself at deploy time; Vite only copies
 * them. A malformed block, a rule count past the documented limit or a redirect reaching into the API prefix is
 * invisible to type-check and lint, and surfaces as a production 404 instead.
 */
const SECURITY_HEADER_NAMES =
  /^(?:content-security-policy(?:-report-only)?|x-frame-options|x-content-type-options|referrer-policy|strict-transport-security|permissions-policy|feature-policy|cross-origin-(?:opener|embedder|resource)-policy|x-xss-protection)$/i;

/** Documented Pages limits: platform/limits (headers, redirects) and functions/routing (invocation routes). */
const HEADERS_MAX_RULES = 100;
const HEADERS_MAX_LINE_CHARS = 2000;
const ROUTES_MAX_RULES = 100;
const ROUTES_MAX_RULE_CHARS = 100;
const REDIRECTS_MAX_STATIC = 2000;
const REDIRECTS_MAX_DYNAMIC = 100;

interface PagesFileLine {
  text: string;
  /** Both `_headers` and `_redirects` use leading whitespace to mean "attached to the line above". */
  indented: boolean;
}

function pagesFileLines(source: string): PagesFileLine[] {
  const lines: PagesFileLine[] = [];
  for (const raw of source.split("\n")) {
    const text = raw.trim();
    if (text === "" || text.startsWith("#")) continue;
    lines.push({ text, indented: /^\s/.test(raw) });
  }
  return lines;
}

function assertPagesHeaders(source: string): void {
  const lines = pagesFileLines(source);
  let rules = 0;
  for (const { text, indented } of lines) {
    if (!indented) rules += 1;
    if (text.length > HEADERS_MAX_LINE_CHARS) {
      throw new Error(
        `public/_headers: a line is ${text.length} chars, above the ${HEADERS_MAX_LINE_CHARS} Pages limit`,
      );
    }
    // `! Name` detaches a header, and the name is what decides whether this is one of the banned ones.
    const name = /^!?\s*([A-Za-z0-9-]+)\s*:/.exec(text)?.[1];
    if (name !== undefined && SECURITY_HEADER_NAMES.test(name)) {
      throw new Error(
        `public/_headers: "${name}" is a security/policy header, which this repository deliberately does not send - ` +
          "Cloudflare Pages owns the edge policy. See AGENTS.md.",
      );
    }
  }
  if (rules > HEADERS_MAX_RULES) {
    throw new Error(`public/_headers: ${rules} rules, above the ${HEADERS_MAX_RULES} Pages limit`);
  }
}

interface PagesRoutes {
  version: number;
  include: string[];
  exclude: string[];
}

function assertPagesRoutes(source: string, apiPrefix: string): void {
  const routes = JSON.parse(source) as PagesRoutes;
  if (routes.version !== 1) {
    throw new Error(`public/_routes.json: version ${routes.version}, expected 1`);
  }
  if (routes.include.length === 0) {
    throw new Error(
      "public/_routes.json: at least one include rule is required - with none, Pages invokes a Function for every " +
        "request, so static assets stop being free and unlimited",
    );
  }
  const rules = [...routes.include, ...routes.exclude];
  if (rules.length > ROUTES_MAX_RULES) {
    throw new Error(`public/_routes.json: ${rules.length} rules, above the ${ROUTES_MAX_RULES} Pages limit`);
  }
  for (const rule of rules) {
    if (!rule.startsWith("/")) {
      throw new Error(`public/_routes.json: "${rule}" is not an absolute path rule`);
    }
    if (rule.length > ROUTES_MAX_RULE_CHARS) {
      throw new Error(`public/_routes.json: "${rule}" is longer than the ${ROUTES_MAX_RULE_CHARS} character limit`);
    }
  }
  // Every invoked route has to sit under the API prefix: an include rule on a page path makes that page run through a Function.
  const stray = routes.include.filter((rule) => !rule.startsWith(`${apiPrefix}/`));
  if (stray.length > 0) {
    throw new Error(
      `public/_routes.json: include rule(s) outside "${apiPrefix}/": ${stray.join(", ")} - a page path that invokes ` +
        "a Function is exactly what this file exists to prevent",
    );
  }
}

function assertPagesRedirects(source: string, apiPrefix: string): void {
  const lines = pagesFileLines(source);
  let dynamic = 0;
  for (const { text } of lines) {
    const [from, to, code] = text.split(/\s+/);
    if (from === undefined || to === undefined) {
      throw new Error(`public/_redirects: "${text}" is not a "source destination [code]" rule`);
    }
    // Pages applies `_redirects` while serving the static side of the request, so a rule that reaches into the API prefix answers an /api URL with the SPA shell.
    if (from === apiPrefix || from.startsWith(`${apiPrefix}/`) || from.startsWith(`${apiPrefix}*`)) {
      throw new Error(`public/_redirects: "${from}" would answer an API URL with the SPA shell`);
    }
    // A catch-all answers a path no asset matched with the 200 HTML shell, and `_headers` keeps that body immutable for a
    // year under `/assets/<hash>.js`, where the next load reads HTML as a module script.
    if (from === "/*") {
      throw new Error(
        `public/_redirects: "${text}" answers every path with the SPA shell, including a missing asset - Pages' own ` +
          "fallback plus public/assets/404.html are what split those two apart",
      );
    }
    if (code !== undefined && !/^[1-9]\d\d$/.test(code)) {
      throw new Error(`public/_redirects: "${text}" has status "${code}", expected a three-digit code`);
    }
    if (from.includes("*") || from.includes(":")) dynamic += 1;
  }
  const staticCount = lines.length - dynamic;
  if (staticCount > REDIRECTS_MAX_STATIC || dynamic > REDIRECTS_MAX_DYNAMIC) {
    throw new Error(
      `public/_redirects: ${staticCount} static and ${dynamic} dynamic rules, above the ` +
        `${REDIRECTS_MAX_STATIC}/${REDIRECTS_MAX_DYNAMIC} Pages limits`,
    );
  }
}

/**
 * Pages serves its implicit SPA fallback - the shell for any path that matches no file - only while `public/404.html`
 * is absent; a `404.html` is answered instead, and the closest one above the request path wins. `public/assets/404.html`
 * is therefore the one that turns a missing `/assets/<hash>.js` into a real 404, and a top-level `404.html` would trade
 * every deep link for that.
 */
function assertSpaFallback(ctx: GuardContext): void {
  const publicFiles = listDir(ctx.rootDir, "public").map((entry) => entry.name);
  if (publicFiles.includes("404.html")) {
    throw new Error(
      "public/404.html: a top-level 404.html switches Pages' SPA fallback off, so every deep link answers 404 - the " +
        "asset boundary belongs in public/assets/404.html",
    );
  }
  const assetFiles = listDir(ctx.rootDir, "public/assets").map((entry) => entry.name);
  if (!assetFiles.includes("404.html")) {
    throw new Error(
      "public/assets/404.html: missing, so a request for a file under /assets/ that the deployment no longer holds is " +
        "answered with the 200 HTML shell and cached immutable for a year",
    );
  }
}

/**
 * The files Cloudflare Pages parses at deploy time, plus the 404 placement its SPA fallback depends on: `_headers` may
 * not carry a security or policy header, `_routes.json` may only invoke a Function under the API prefix, `_redirects`
 * may not answer an API URL - or a path no asset matched - with the SPA shell. `apiPrefix` is passed in so this rule
 * stays a pure function of the bytes handed in.
 */
export function pagesRule(apiPrefix: string): GuardRule {
  return {
    id: "pages",
    watches: ["public/_headers", "public/_routes.json", "public/_redirects"],
    watchesPrefix: "public/",
    run(ctx: GuardContext) {
      assertPagesHeaders(ctx.readText("public/_headers"));
      assertPagesRoutes(ctx.readText("public/_routes.json"), apiPrefix);
      assertPagesRedirects(ctx.readText("public/_redirects"), apiPrefix);
      assertSpaFallback(ctx);
    },
  };
}

/** Pads each segment so a plain string comparison orders `10.0.0` above `9.0.0`. */
function paddedVersion(version: string): string {
  return version
    .split(".")
    .map((part) => part.padStart(6, "0"))
    .join(".");
}

/**
 * The Node running this build has to meet the floor `engines.node` declares: the Pages build image picks its own Node,
 * and without this rule an image below the floor fails somewhere obscure - the first `node build/*.ts` of the pipeline.
 */
function assertBuildNodeVersion(ctx: GuardContext): void {
  const engines = (JSON.parse(ctx.readText("package.json")) as { engines?: { node?: string } }).engines?.node;
  const floor = /^>=\s*(\d+\.\d+\.\d+)$/.exec(engines ?? "")?.[1];
  if (floor === undefined) {
    throw new Error(`package.json: engines.node "${engines ?? "none"}" is not of the form ">=X.Y.Z"`);
  }
  // A prerelease build of Node reports e.g. `v26.0.0-rc.1`: the three leading numbers are what the floor compares to.
  const running = /^v?(\d+\.\d+\.\d+)/.exec(process.version)?.[1];
  if (running === undefined) {
    throw new Error(`process.version "${process.version}" carries no X.Y.Z version to compare with the floor`);
  }
  if (paddedVersion(running) < paddedVersion(floor)) {
    throw new Error(`Node ${running} is below the >=${floor} floor package.json declares`);
  }
}

/**
 * The Node floor: `engines.node` is the declaration and this rule is the check, so a machine or a build image below
 * it is named here rather than failing later inside the toolchain.
 */
export const runtimeRule: GuardRule = {
  id: "runtime",
  watches: ["package.json"],
  run(ctx: GuardContext) {
    assertBuildNodeVersion(ctx);
  },
};
