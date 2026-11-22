export const CLIENT_OUT_DIR_NAME = "dist";
export const VERSION_DIRS = ["assets", "icons", "fonts"];
export const VERSION_FILES = ["index.html", "manifest.webmanifest"];
export { API_PREFIX } from "../src/shared/config/api.ts";

export const FUNCTIONS_ENTRY = "src/server/entry.ts";
export const FUNCTIONS_OUT = "functions/api/[[route]].js";
export const FUNCTIONS_ROUTE = `/${FUNCTIONS_ENTRY}`;
