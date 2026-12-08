import AsyncStorage from "@react-native-async-storage/async-storage";
import { CONFIRM_WINDOW_MS, isConfirmingTap } from "../confirmDone";
import { isRecord } from "../guards";
import { ConfirmDoneMode } from "../settings";
import type { WidgetCheck } from "./complete";

// Double appui sur le rond d'un widget (1.7, réglage « Terminer une tâche ») : le premier appui
// met la ligne « à confirmer » (rond plein, « Encore une fois pour terminer »), le second dans les
// 3 s coche ; sinon la ligne revient à l'état normal et rien ne change. Un widget ne peut pas
// ouvrir de fenêtre : « Fenêtre de confirmation » y demande aussi un double appui. « Appui
// simple » coche tout de suite.
// Le premier appui est enregistré (le gestionnaire des widgets peut être relancé entre deux appuis).

export const WIDGET_ARMED_KEY = "WIDGET_ARMED";

export interface ArmedCheck extends WidgetCheck {
  at: number; // moment du premier appui
}

export const sameCheck = (a: WidgetCheck, b: WidgetCheck) => a.taskId === b.taskId && a.stepId === b.stepId;

function parseArmed(json: string | null): ArmedCheck | null {
  try {
    const raw: unknown = JSON.parse(json ?? "null");
    if (!isRecord(raw) || typeof raw.taskId !== "string" || typeof raw.at !== "number") return null;
    return { taskId: raw.taskId, stepId: typeof raw.stepId === "string" ? raw.stepId : null, at: raw.at };
  } catch {
    return null;
  }
}

// Premier appui encore valable à cette heure (sinon null)
export async function loadArmed(now: number): Promise<ArmedCheck | null> {
  const armed = parseArmed(await AsyncStorage.getItem(WIDGET_ARMED_KEY));
  return armed && isConfirmingTap(armed.at, now) ? armed : null;
}

// Appui sur un rond : « check » (cocher maintenant) ou « armed » (premier appui enregistré)
export async function tapFromWidget(check: WidgetCheck, mode: ConfirmDoneMode, now: number): Promise<"check" | ArmedCheck> {
  if (mode === "single") return "check";
  const armed = await loadArmed(now);
  if (armed && sameCheck(armed, check)) {
    await AsyncStorage.removeItem(WIDGET_ARMED_KEY);
    return "check";
  }
  const next: ArmedCheck = { ...check, at: now };
  await AsyncStorage.setItem(WIDGET_ARMED_KEY, JSON.stringify(next));
  return next;
}

// Fin du délai : le premier appui est oublié, sauf s'il a été remplacé ou confirmé entre-temps.
// Renvoie true s'il était encore là (la ligne doit revenir à l'état normal).
export async function expireArmed(armed: ArmedCheck): Promise<boolean> {
  const stored = parseArmed(await AsyncStorage.getItem(WIDGET_ARMED_KEY));
  if (!stored || stored.at !== armed.at || !sameCheck(stored, armed)) return false;
  await AsyncStorage.removeItem(WIDGET_ARMED_KEY);
  return true;
}

export { CONFIRM_WINDOW_MS };
