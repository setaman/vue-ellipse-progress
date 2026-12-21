import type { App } from "vue";
import VeProgress from "./components/VueEllipseProgress.vue";

const install = (app: App, name = "ve-progress") => app.component(name, VeProgress);
export default install;
export { VeProgress, install };
