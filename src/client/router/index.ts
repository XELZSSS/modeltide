import { createBrowserRouter } from "react-router";
import { attachRouter } from "./navigation";
import { ROUTES } from "./routes";

export const router = createBrowserRouter(ROUTES);

attachRouter(router);
