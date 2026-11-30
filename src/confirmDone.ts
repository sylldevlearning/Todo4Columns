import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { showAlert } from "./appWindows";
import { t } from "./i18n";
import { ConfirmDoneMode } from "./settings";

// Confirmation avant de terminer une tâche (1.7), réglage « Terminer une tâche » :
// - « double » (par défaut) : le premier appui sur le cercle le met « à confirmer » (cercle qui se
//   remplit, « Encore une fois pour terminer ») ; un second appui dans les 3 s termine, sinon
//   rien ne change ;
// - « dialog » : fenêtre « Terminer « titre » ? » Oui / Non ;
// - « single » : un appui termine (comme avant la 1.7).
// S'applique au cercle des cartes, au panneau rapide et aux widgets. Le glissement vers la droite
// et l'action d'accessibilité « Terminer » restent directs : ce sont déjà des gestes volontaires.
// Rouvrir une tâche terminée reste direct.

export const CONFIRM_WINDOW_MS = 3000;

// Fenêtre « Terminer « titre » ? »
export function askToComplete(title: string, onConfirm: () => void): void {
  showAlert(t.confirmDone.title(title), undefined, [
    { text: t.confirmDone.no, style: "cancel" },
    { text: t.confirmDone.yes, onPress: onConfirm },
  ]);
}

// Premier ou second appui en mode double : faut-il terminer ?
// armedAt : moment du premier appui encore valable (null : aucun)
export const isConfirmingTap = (armedAt: number | null, now: number) =>
  armedAt !== null && now - armedAt <= CONFIRM_WINDOW_MS;

// Appui sur le cercle d'une tâche (carte, panneau rapide). armed : cercle « à confirmer ».
// getMode est lu au moment de l'appui (réglage changé entre-temps).
export function useConfirmDone(getMode: () => ConfirmDoneMode) {
  const [armed, setArmed] = useState(false);
  const armedAt = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const disarm = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    armedAt.current = null;
    setArmed(false);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // Demande de terminer : onDone est lancé tout de suite, après confirmation, ou jamais
  const request = (title: string, onDone: () => void) => {
    const mode = getMode();
    if (mode === "single") return onDone();
    if (mode === "dialog") return askToComplete(title, onDone);
    if (isConfirmingTap(armedAt.current, Date.now())) {
      disarm();
      onDone();
      return;
    }
    armedAt.current = Date.now();
    setArmed(true);
    AccessibilityInfo.announceForAccessibility(t.confirmDone.again);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(disarm, CONFIRM_WINDOW_MS);
  };

  return { armed, request, disarm };
}
