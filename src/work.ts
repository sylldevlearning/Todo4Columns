import { parseProgress } from "./progress";
import { automaticStamp } from "./sync/merge";
import { Task } from "./types";

// Travail sur une tâche (1.7) : « Commencer » la met en cours, « J'arrête ici » la met en pause
// avec son avancement. Une seule tâche en cours à la fois.
// - startedAt : début de la séance en cours (absent : pas en cours) ;
// - timeSpent : temps des séances terminées, en ms (absent : 0).
// Le temps continue de compter app fermée : la séance dure de startedAt jusqu'à la pause.
// Fonctions pures, partagées par l'app et les tests.

// Tâche en cours : commencée, ni terminée ni archivée
export const isInProgress = (task: Task): boolean =>
  typeof task.startedAt === "number" && !task.isDone && task.archivedAt === null;

// Temps passé sur une tâche, séance en cours comprise
export function timeSpentOf(task: Pick<Task, "startedAt" | "timeSpent">, now: number): number {
  const done = task.timeSpent ?? 0;
  return typeof task.startedAt === "number" ? done + Math.max(0, now - task.startedAt) : done;
}

// La plus récemment commencée ; à égalité, choix fixe (identifiant le plus grand) pour que tous
// les téléphones choisissent la même
const startedLater = (a: Task, b: Task) => a.startedAt! > b.startedAt! || (a.startedAt === b.startedAt && a.id > b.id);

// Tâche en cours (la plus récemment commencée si deux téléphones en ont commencé une chacun)
export function currentTask(tasks: Task[]): Task | null {
  let current: Task | null = null;
  for (const task of tasks) {
    if (isInProgress(task) && (current === null || startedLater(task, current))) current = task;
  }
  return current;
}

// Après une fusion (synchronisation) : une seule séance en cours, la plus récemment commencée.
// Les autres sont closes à son startedAt (le moment où l'on est passé à elle), datées comme un
// changement automatique : le même calcul sur tous les téléphones, donc la même version partout,
// et le temps n'est jamais compté deux fois. Même liste si rien ne change.
export function closeOtherSessions(tasks: Task[]): Task[] {
  const current = currentTask(tasks);
  const others = tasks.filter((t) => typeof t.startedAt === "number" && t !== current);
  if (others.length === 0) return tasks;
  // Pas de tâche en cours (terminées, archivées) : leurs séances s'arrêtent à leur propre début
  const at = (t: Task) => (current ? current.startedAt! : t.startedAt!);
  return tasks.map((t) =>
    typeof t.startedAt === "number" && t !== current
      ? { ...endSession(t, at(t)), modifiedAt: automaticStamp(t, at(t)) }
      : t
  );
}

// Retour à une copie (import d'une sauvegarde, copie Drive, copie de secours) : une séance en
// cours dans la copie est close à la date de la copie, sinon le temps écoulé depuis serait compté
export const closeSessionsAt = (tasks: Task[], at: number): Task[] =>
  tasks.map((t) => (typeof t.startedAt === "number" ? endSession(t, at) : t));

// Fin de la séance : temps ajouté au cumul, startedAt retiré (clé absente plutôt que null, pour
// que la tâche ait le même contenu qu'avant d'être commencée)
export function endSession(task: Task, now: number): Task {
  if (typeof task.startedAt !== "number") return task;
  const { startedAt: _ignored, ...rest } = task;
  const spent = timeSpentOf(task, now);
  return spent > 0 ? { ...rest, timeSpent: spent } : rest;
}

// « Commencer » : la tâche passe en cours ; les autres tâches en cours sont mises en pause (leur
// temps est gardé). Même liste si la tâche n'existe pas, est terminée ou déjà en cours.
export function startIn(tasks: Task[], id: string, now: number): Task[] {
  const target = tasks.find((t) => t.id === id);
  if (!target || target.isDone || isInProgress(target)) return tasks;
  return tasks.map((t) => {
    if (t.id === id) return { ...endSession(t, now), startedAt: now };
    return typeof t.startedAt === "number" ? endSession(t, now) : t;
  });
}

// « J'arrête ici » : la séance se termine et l'avancement est enregistré (progress : 0 à 100,
// undefined pour le laisser tel quel). Même liste si la tâche n'existe pas.
export function pauseIn(tasks: Task[], id: string, now: number, progress?: number): Task[] {
  const target = tasks.find((t) => t.id === id);
  if (!target) return tasks;
  const value = progress === undefined ? undefined : parseProgress(progress);
  if (typeof target.startedAt !== "number" && (value === undefined || value === (target.progress ?? null))) {
    return tasks;
  }
  return tasks.map((t) =>
    t.id === id ? { ...endSession(t, now), ...(value !== undefined ? { progress: value } : {}) } : t
  );
}

// Les deux façons de dire où on en est : « J'en ai fait… » et « Il me reste… »
export type ProgressSide = "done" | "left";

// Valeur enregistrée (fait) d'après le choix affiché : « il me reste 30 % » = 70 % fait
export const progressFromChoice = (side: ProgressSide, value: number) => (side === "done" ? value : 100 - value);

// Choix affiché d'après la valeur enregistrée
export const choiceFromProgress = (side: ProgressSide, progress: number) =>
  side === "done" ? progress : 100 - progress;

// Lecture des champs enregistrés (schéma v9) : absents ou invalides, la tâche n'est pas en cours
export const parseStartedAt = (raw: unknown): number | null =>
  typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : null;

export const parseTimeSpent = (raw: unknown): number =>
  typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;

// Absence prolongée (app fermée ou en arrière-plan) après laquelle l'app demande si on travaille
// toujours sur la tâche en cours
export const STILL_WORKING_AFTER_MS = 30 * 60 * 1000;

// Heures et minutes d'une durée (minutes arrondies à l'inférieur)
export function durationParts(ms: number): { hours: number; minutes: number } {
  const total = Math.max(0, Math.floor(ms / 60000));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}
