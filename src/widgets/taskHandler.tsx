import type { WidgetTaskHandlerProps } from "react-native-android-widget";
import { loadSettings } from "../settings";
import { checkFromWidget, WidgetCheck } from "./complete";
import { CONFIRM_WINDOW_MS, expireArmed, tapFromWidget } from "./confirm";
import { COMPLETE_ACTION } from "./links";
import { readStoredSource, refreshWidgets, renderWidget, WIDGET_NAMES } from "./render";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Gestionnaire Android des widgets (tâche JavaScript sans écran) : ajout, redimensionnement,
// rafraîchissement périodique, et coche d'une tâche depuis un widget.
export async function widgetTaskHandler({
  widgetInfo,
  widgetAction,
  clickAction,
  clickActionData,
  renderWidget: draw,
}: WidgetTaskHandlerProps): Promise<void> {
  if (widgetAction === "WIDGET_DELETED") return;

  if (widgetAction === "WIDGET_CLICK") {
    if (clickAction !== COMPLETE_ACTION) return; // liens : ouverts par Android
    const taskId = typeof clickActionData?.taskId === "string" ? clickActionData.taskId : null;
    const stepId = typeof clickActionData?.stepId === "string" ? clickActionData.stepId : null;
    if (taskId === null) return;
    const check: WidgetCheck = { taskId, stepId };
    // Double appui (réglage « Terminer une tâche ») : le premier appui met la ligne « à confirmer »
    // dans tous les widgets, puis la remet comme avant après 3 s sans second appui
    const tap = await tapFromWidget(check, (await loadSettings()).confirmDone, Date.now());
    if (tap !== "check") {
      await refreshWidgets(await readStoredSource());
      await sleep(CONFIRM_WINDOW_MS);
      if (await expireArmed(tap)) await refreshWidgets(await readStoredSource());
      return;
    }
    const result = await checkFromWidget(check);
    // App ouverte : ses widgets sont redessinés après la mise à jour de ses tâches (WidgetSync)
    if (result === "live") return;
    const source = await readStoredSource();
    draw(renderWidget(widgetInfo.widgetName, widgetInfo, source));
    await refreshWidgets(source, WIDGET_NAMES.filter((n) => n !== widgetInfo.widgetName));
    return;
  }

  // Ajout, redimensionnement, rafraîchissement : données enregistrées (ou celles de l'app ouverte,
  // enregistrées au plus tard une demi-seconde après chaque changement)
  draw(renderWidget(widgetInfo.widgetName, widgetInfo, await readStoredSource()));
}
