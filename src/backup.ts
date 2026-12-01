import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import {
  Completion,
  COMPLETION_LOG_KEY,
  COMPLETION_LOG_VERSION,
  parseLogJson,
  seedLog,
} from "./completionLog";
import { parseStoredTasks, serializeTasks, TASKS_SCHEMA_VERSION } from "./migrations";
import { closeSessionsAt } from "./work";
import { parseReviewWeeksJson, REVIEW_LOG_KEY } from "./review";
import { parseSettings, SETTINGS_KEY, SETTINGS_SCHEMA_VERSION, Settings } from "./settings";
import { STORAGE_KEY } from "./storage";
import { isWeekKey } from "./balance";
import { pad } from "./dates";
import { CATEGORY_KEYS, isRecord } from "./guards";
import { Category, Task } from "./types";

// Sauvegarde manuelle : un fichier JSON avec les tâches, les réglages, le journal des fins de
// tâches et l'historique des revues. Les tâches gardent leur format enregistré (avec leur
// schemaVersion) : un fichier ancien passe par les migrations existantes.

export const BACKUP_APP = "dofirst";
export const BACKUP_VERSION = 1;
// Copie des données actuelles, écrite juste avant un import
export const PRE_IMPORT_BACKUP_KEY = "BACKUP_BEFORE_IMPORT";

export interface BackupFile {
  app: typeof BACKUP_APP;
  backupVersion: number;
  createdAt: number;
  tasks: unknown; // contenu de TASKS_4COLS : { schemaVersion, tasks }
  settings: unknown; // contenu de SETTINGS : { schemaVersion, settings }
  completionLog: Completion[];
  reviewWeeks: string[];
}

export interface BackupContent {
  createdAt: number;
  tasks: Task[];
  settings: Settings;
  completions: Completion[];
  reviewWeeks: string[];
}

export type ParsedBackup =
  | { ok: true; backup: BackupContent }
  | { ok: false; reason: "invalid" | "newer" | "tooLarge" };

// Taille maximale d'un fichier à importer : une sauvegarde de plusieurs milliers de tâches pèse
// moins d'1 Mo. Au-delà, ce n'est pas une sauvegarde DoFirst, et la lire saturerait la mémoire.
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

// Fichier trop volumineux, refusé sans être lu
export class BackupTooLargeError extends Error {}

// « dofirst-sauvegarde-2026-10-23.json »
export function backupFileName(now: number, prefix: string): string {
  const d = new Date(now);
  return `${prefix}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

export function buildBackup(content: Omit<BackupContent, "createdAt">, now: number): BackupFile {
  return {
    app: BACKUP_APP,
    backupVersion: BACKUP_VERSION,
    createdAt: now,
    // Les identifiants de notifications n'ont de sens que sur ce téléphone
    tasks: JSON.parse(serializeTasks(content.tasks.map((t) => ({ ...t, notificationIds: [] })))),
    settings: { schemaVersion: SETTINGS_SCHEMA_VERSION, settings: content.settings },
    completionLog: content.completions,
    reviewWeeks: content.reviewWeeks,
  };
}


// Vérifie et lit un fichier de sauvegarde. Rien n'est écrit ici.
export function parseBackup(json: string, now: number = Date.now()): ParsedBackup {
  if (json.length > MAX_BACKUP_BYTES) return { ok: false, reason: "tooLarge" };
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (!isRecord(data) || data.app !== BACKUP_APP || typeof data.backupVersion !== "number") {
    return { ok: false, reason: "invalid" };
  }
  // Fichier d'une version plus récente de l'app : refusé plutôt que mal lu
  const tasksVersion = isRecord(data.tasks) ? data.tasks.schemaVersion : undefined;
  if (
    data.backupVersion > BACKUP_VERSION ||
    (typeof tasksVersion === "number" && tasksVersion > TASKS_SCHEMA_VERSION)
  ) {
    return { ok: false, reason: "newer" };
  }
  if (!Array.isArray(data.tasks) && !(isRecord(data.tasks) && Array.isArray(data.tasks.tasks))) {
    return { ok: false, reason: "invalid" };
  }

  let tasks: Task[];
  try {
    // Une tâche sans titre n'aurait ni carte lisible ni notification utile : écartée
    tasks = parseStoredTasks(JSON.stringify(data.tasks), now).tasks.filter((t) => t.title.trim() !== "");
  } catch {
    return { ok: false, reason: "invalid" };
  }
  // Sans journal (fichier incomplet) : repris des tâches terminées, comme au premier lancement
  const completions = !Array.isArray(data.completionLog)
    ? seedLog(tasks, now)
    : data.completionLog
        .filter(
        (c): c is Completion =>
          isRecord(c) &&
          typeof c.date === "number" &&
          Number.isFinite(c.date) &&
          CATEGORY_KEYS.includes(c.category as Category)
      );
  const reviewWeeks = Array.isArray(data.reviewWeeks)
    ? data.reviewWeeks.filter(isWeekKey)
    : [];

  const createdAt = typeof data.createdAt === "number" ? data.createdAt : now;
  return {
    ok: true,
    backup: {
      createdAt,
      // Séance en cours dans le fichier : close à sa date (le temps écoulé depuis ne compte pas)
      tasks: closeSessionsAt(tasks, createdAt).map((t) => ({ ...t, notificationIds: [] })),
      settings: parseSettings(data.settings === undefined ? null : JSON.stringify(data.settings)),
      completions,
      reviewWeeks,
    },
  };
}

// Origine d'une copie de secours : import d'un fichier, ou action de synchronisation
// (« Remplacer par Google Drive », « Revenir à une copie »). La seconde s'annule par fusion.
export type PreImportOrigin = "import" | "sync";

// Copie créée ou supprimée : l'écran Réglages met à jour « Annuler le dernier import »
const copyListeners = new Set<() => void>();
export function subscribePreImportCopy(listener: () => void): () => void {
  copyListeners.add(listener);
  return () => copyListeners.delete(listener);
}

// Copie de secours des données actuelles, telles qu'enregistrées, avant de les remplacer
export async function savePreImportCopy(now: number, origin: PreImportOrigin = "import"): Promise<void> {
  const keys = [STORAGE_KEY, SETTINGS_KEY, COMPLETION_LOG_KEY, REVIEW_LOG_KEY];
  const values = await AsyncStorage.multiGet(keys);
  await AsyncStorage.setItem(
    PRE_IMPORT_BACKUP_KEY,
    JSON.stringify({ createdAt: now, origin, data: Object.fromEntries(values) })
  );
  copyListeners.forEach((l) => l());
}

export interface PreImportCopyInfo {
  createdAt: number;
  origin: PreImportOrigin;
}

// Date et origine de la copie de secours (donc du dernier import), ou null s'il n'y en a pas
export async function preImportCopyInfo(): Promise<PreImportCopyInfo | null> {
  const json = await AsyncStorage.getItem(PRE_IMPORT_BACKUP_KEY);
  if (json === null) return null;
  try {
    const data = JSON.parse(json) as { createdAt?: unknown; origin?: unknown };
    return {
      createdAt: typeof data.createdAt === "number" ? data.createdAt : 0,
      origin: data.origin === "sync" ? "sync" : "import",
    };
  } catch {
    return { createdAt: 0, origin: "import" };
  }
}

// Date de la copie de secours, ou null
export async function preImportCopyDate(): Promise<number | null> {
  return (await preImportCopyInfo())?.createdAt ?? null;
}

// Relit la copie de secours : les données telles qu'elles étaient avant le dernier import.
// Lève une erreur si elle est illisible (rien n'est alors modifié).
export async function readPreImportCopy(now: number = Date.now()): Promise<BackupContent> {
  const json = await AsyncStorage.getItem(PRE_IMPORT_BACKUP_KEY);
  if (json === null) throw new Error("Aucune copie de secours");
  const { createdAt, data } = JSON.parse(json) as {
    createdAt: number;
    data: Record<string, string | null>;
  };
  const tasks = parseStoredTasks(data[STORAGE_KEY] ?? null, now).tasks;
  const log = data[COMPLETION_LOG_KEY] ?? null;
  return {
    createdAt,
    tasks,
    settings: parseSettings(data[SETTINGS_KEY] ?? null),
    // Sans journal enregistré à l'époque : repris des tâches, comme au premier lancement
    completions: log === null ? seedLog(tasks, now) : parseLogJson(log),
    reviewWeeks: parseReviewWeeksJson(data[REVIEW_LOG_KEY] ?? null),
  };
}

export async function removePreImportCopy(): Promise<void> {
  await AsyncStorage.removeItem(PRE_IMPORT_BACKUP_KEY);
  copyListeners.forEach((l) => l());
}

// Écrit les données importées (les tâches et le journal sont aussi remplacés en mémoire)
export async function writeImported(backup: BackupContent): Promise<void> {
  await AsyncStorage.multiSet([
    [STORAGE_KEY, serializeTasks(backup.tasks)],
    [SETTINGS_KEY, JSON.stringify({ schemaVersion: SETTINGS_SCHEMA_VERSION, settings: backup.settings })],
    [COMPLETION_LOG_KEY, JSON.stringify({ schemaVersion: COMPLETION_LOG_VERSION, entries: backup.completions })],
    [REVIEW_LOG_KEY, JSON.stringify({ schemaVersion: 1, weeks: backup.reviewWeeks })],
  ]);
}

// Fichiers exportés : « dofirst-… .json » dans le cache
const isExportedFile = (name: string) => name.startsWith("dofirst-") && name.endsWith(".json");

// Supprime les fichiers exportés restés dans le cache (ils contiennent toutes les données).
// Pas juste après le partage : l'appli choisie (Gmail, Drive…) peut encore lire le fichier une
// fois la feuille de partage refermée. Appelée au lancement de l'app et avant chaque export.
export function removeExportedFiles(): void {
  try {
    for (const entry of new Directory(Paths.cache).list()) {
      if (entry instanceof File && isExportedFile(entry.name)) entry.delete();
    }
  } catch (e) {
    console.warn("Nettoyage des sauvegardes exportées impossible :", e);
  }
}

// Écrit le fichier dans le cache et ouvre le partage natif (Drive, mail, fichiers…)
export async function shareBackupFile(file: BackupFile, name: string, dialogTitle: string): Promise<void> {
  removeExportedFiles();
  const target = new File(Paths.cache, name);
  target.create({ overwrite: true });
  target.write(JSON.stringify(file, null, 2));
  await Sharing.shareAsync(target.uri, {
    mimeType: "application/json",
    UTI: "public.json",
    dialogTitle,
  });
}

// Choix d'un fichier dans le sélecteur du système (aucune permission de stockage) ;
// null si l'utilisateur annule. Certains gestionnaires de fichiers donnent au .json un type
// générique : ils sont acceptés, le contenu est vérifié ensuite.
export async function pickBackupText(): Promise<string | null> {
  const picked = await File.pickFileAsync({
    mimeTypes: ["application/json", "text/plain", "application/octet-stream"],
  });
  if (picked.canceled || !picked.result) return null;
  if (picked.result.size > MAX_BACKUP_BYTES) throw new BackupTooLargeError();
  return picked.result.text();
}
