import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/sections.css";
import { initConfigurator } from "./modules/configurator";
import { initCounters } from "./modules/counters";
import { initDialog } from "./modules/dialog";
import { initHeroGL } from "./modules/hero-gl";
import { initNav } from "./modules/nav";
import { motionAllowed } from "./modules/prefs";
import { splitWords } from "./modules/split";
import { initTheme } from "./modules/theme";

const motion = motionAllowed();
document.documentElement.classList.toggle("motion-ok", motion);

const title = document.querySelector<HTMLElement>("[data-split]");
if (title) splitWords(title);

initTheme();
initNav();
initDialog();
initConfigurator(motion);
initCounters(motion);

if (motion) {
  // Animasyon kütüphanelerini ayrı parça olarak yükle: ilk boyamayı engellemesin.
  void import("./modules/motion").then(({ initMotion }) => { initMotion(); });
}

const startGL = (): void => { initHeroGL(motion); };
if ("requestIdleCallback" in window) requestIdleCallback(startGL, { timeout: 1200 });
else setTimeout(startGL, 300);
