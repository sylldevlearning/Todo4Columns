import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { showAlert } from "../appWindows";
import { isForeground } from "../hooks/useForeground";
import { t } from "../i18n";
import { waitForFirstSync } from "../sync/firstSync";
import { TasksState, useTaskActions, useTasksSelector } from "../store/TasksContext";
import { currentTask, STILL_WORKING_AFTER_MS } from "../work";
import { askWhereYouAre } from "../workControl";
import { formatTimeSpent } from "./WorkBadge";

const selectReady = ({ isLoaded, loadError }: TasksState) => isLoaded && !loadError;

// Une tâche est en cours et l'app a été fermée (le temps a continué de compter) : à la
// réouverture, « Tu travailles toujours dessus ? ». « J'ai arrêté » ouvre « Où en es-tu ? ».
// Au lancement de l'app, et au retour après au moins 30 min en arrière-plan.
export default function StillWorkingPrompt() {
  const ready = useTasksSelector(selectReady);
  const { getTasksState } = useTaskActions();
  const askedAtLaunch = useRef(false);

  const ask = () => {
    const task = currentTask(getTasksState().tasks);
    if (!task) return;
    showAlert(t.work.stillTitle, t.work.stillBody(task.title, formatTimeSpent(Date.now() - task.startedAt!)), [
      { text: t.work.stillNo, onPress: () => askWhereYouAre(task.id) },
      { text: t.work.stillYes, style: "cancel" },
    ]);
  };

  // Au lancement, la question attend la première synchronisation (compte Google Drive connecté) :
  // la tâche a pu être arrêtée ou avancée sur un autre téléphone, et une réponse donnée ici
  // avant écraserait cette version plus récente. La tâche en cours est relue ensuite.
  useEffect(() => {
    if (!ready || askedAtLaunch.current) return;
    askedAtLaunch.current = true;
    let cancelled = false;
    void waitForFirstSync().then(() => {
      if (!cancelled) ask();
    });
    return () => {
      cancelled = true;
    };
  }, [ready]);

  useEffect(() => {
    let leftAt: number | null = null;
    const subscription = AppState.addEventListener("change", (state) => {
      if (!isForeground(state)) {
        leftAt ??= Date.now();
        return;
      }
      if (leftAt !== null && Date.now() - leftAt >= STILL_WORKING_AFTER_MS) ask();
      leftAt = null;
    });
    return () => subscription.remove();
  }, []);

  return null;
}
