import { createApp } from "vue";
import { createPinia } from "pinia";
import { VueQueryPlugin } from "@tanstack/vue-query";
import App from "./app.vue";
import { router } from "./router";
import { queryClient } from "./api/query/client";
import { initBootstrap } from "./bootstrap";
import { installClientErrorReporting, reportClientError } from "./monitoring";
import { vTooltip } from "./directives/tooltip";
import "@/styles/globals.css";

installClientErrorReporting();

const app = createApp(App);

app.use(createPinia());
app.use(VueQueryPlugin, { queryClient });
app.use(router);

app.directive("tooltip", vTooltip);

app.config.errorHandler = (err, _instance, info) => {
  reportClientError("app.errorHandler", err, { info });
};

const root = document.getElementById("root");
if (!root) throw new Error("missing #root element");

router.onError((err) => reportClientError("router", err));

app.mount(root);

await router.isReady().catch((err: unknown) => reportClientError("router.isReady", err));

initBootstrap();
