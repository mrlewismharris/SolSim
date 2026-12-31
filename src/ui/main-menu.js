import { setupMissionBrowser } from "./mission-browser.js";
import { setupCalendar } from "./calendar.js";
import { setupWhatsNew } from "./whats-new.js";
import "../styles/main-menu.css";

const $ = (id) => document.getElementById(id);

export function setupMainMenu(launchMission, visitEvent, replayMission, openLearn, openPhoto, openCinematic) {
  const menu = $("mainMenu");
  const trigger = $("menuBtn");
  const missions = setupMissionBrowser(launchMission);
  const calendar = setupCalendar(visitEvent, replayMission);
  const openWhatsNew = setupWhatsNew();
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
    else if (button.id === "openLearn") openLearn();
    else if (button.id === "openPhoto") openPhoto();
    else if (button.id === "openCinematic") openCinematic();
    else if (button.id === "openCalendar") calendar.open();
    else if (button.id === "openWhatsNew") openWhatsNew();
    else if (button.id === "userGuide")
      window.open("https://mrlewismharris.github.io/SolSim/", "_blank", "noopener,noreferrer");
    else if (button.dataset.open) $(button.dataset.open).click();
  };

  return () => {
    missions.refresh();
    calendar.refresh();
  };
}
