import { setupMissionBrowser } from "./mission-browser.js";
import "../styles/main-menu.css";

const $ = (id) => document.getElementById(id);

export function setupMainMenu(launchMission) {
  const menu = $("mainMenu");
  const trigger = $("menuBtn");
  const missions = setupMissionBrowser(launchMission);
  const systemLabel = menu.querySelector('[data-open="systemButton"] span');

  trigger.onclick = () => {
    $("closeSky").click();
    $("timePanel").hidden = true;
    systemLabel.textContent = $("systemButton").getAttribute("aria-pressed") === "true"
      ? "Return to previous view" : "Solar system";
    trigger.setAttribute("aria-expanded", "true");
    menu.showModal();
  };
  menu.onclose = () => trigger.setAttribute("aria-expanded", "false");
  menu.onclick = (event) => {
    const button = event.target.closest("button");
    if (!button) {
      if (event.target === menu && event.clientX >= menu.getBoundingClientRect().right) menu.close();
      return;
    }
    // Close before opening another dialog so focus returns to the toolbar.
    // Keep this click out of the settings drawer's outside-click handler.
    event.stopPropagation();
    menu.close();
    if (button.id === "exploreMissions") missions.open();
    else if (button.dataset.open) $(button.dataset.open).click();
  };

  return missions.refresh;
}
