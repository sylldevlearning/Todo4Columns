import { createSelectableStore, useStoreSelector } from "./store/selectableStore";
import { Task } from "./types";
import { currentTask } from "./work";

// Feuille « Où en es-tu ? » (src/components/WorkSheet.tsx), montée une seule fois à la racine :
// ouverte par « J'arrête ici » (carte, panneau rapide, fiche), par « Commencer » quand une autre
// tâche est en cours, et par « J'ai arrêté » de la question « Tu travailles toujours dessus ? ».

export interface StopRequest {
  taskId: string; // tâche à mettre en pause
  thenStart: string | null; // tâche à commencer ensuite (« Commencer » d'une autre tâche)
}

const requestStore = createSelectableStore<StopRequest | null>(null);
const identity = (request: StopRequest | null) => request;

export const askWhereYouAre = (taskId: string, thenStart: string | null = null) =>
  requestStore.set({ taskId, thenStart });
export const closeWorkSheet = () => requestStore.set(null);
export const getStopRequest = () => requestStore.get();
export const useStopRequest = () => useStoreSelector(requestStore, identity);

// « Commencer » : une autre tâche en cours est d'abord mise en pause, après la question
// « Où en es-tu ? » ; sinon la tâche commence tout de suite. Renvoie true si elle a commencé.
export function requestStart(
  tasks: Task[],
  id: string,
  startTask: (id: string) => void
): boolean {
  const current = currentTask(tasks);
  if (current && current.id !== id) {
    askWhereYouAre(current.id, id);
    return false;
  }
  startTask(id);
  return true;
}
