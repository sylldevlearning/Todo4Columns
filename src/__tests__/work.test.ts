import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { buildBackup, parseBackup } from "../backup";
import { markDoneIn } from "../hooks/useRecurrence";
import { useTasks } from "../hooks/useTasks";
import { parseStoredTasks, serializeTasks, TASKS_SCHEMA_VERSION } from "../migrations";
import { DEFAULT_SETTINGS } from "../settings";
import { backupKeyFor, loadTasks, STORAGE_KEY } from "../storage";
import { resetTombstonesForTests, stampChanges } from "../sync/localChanges";
import { automaticStamp, EMPTY_SYNC_DATA, mergeData, SyncData } from "../sync/merge";
import { buildSyncFile, parseSyncFile } from "../sync/syncFile";
import { makeTask } from "../testing/makeTask";
import { Task } from "../types";
import {
  choiceFromProgress,
  currentTask,
  durationParts,
  isInProgress,
  pauseIn,
  progressFromChoice,
  startIn,
  closeSessionsAt,
  closeOtherSessions,
  timeSpentOf,
} from "../work";
import { requestStart, getStopRequest, closeWorkSheet } from "../workControl";

// Commencer / J'arrête ici (1.7) : tâche en cours, avancement, temps passé, une seule tâche en
// cours, schéma v9 (migration, sauvegarde, synchronisation)

const MIN = 60 * 1000;
const T0 = new Date(2026, 10, 30, 9, 0).getTime();
const find = (tasks: Task[], id: string) => tasks.find((t) => t.id === id)!;

beforeEach(() => {
  resetTombstonesForTests();
  closeWorkSheet();
});

describe("commencer et arrêter", () => {
  it("commencer : la tâche passe en cours ; déjà en cours ou terminée : rien ne change", () => {
    const tasks = [makeTask({ id: "a" }), makeTask({ id: "done", isDone: true })];
    const started = startIn(tasks, "a", T0);
    expect(find(started, "a").startedAt).toBe(T0);
    expect(isInProgress(find(started, "a"))).toBe(true);
    expect(startIn(started, "a", T0 + MIN)).toBe(started);
    expect(startIn(started, "done", T0)).toBe(started);
    expect(startIn(started, "absente", T0)).toBe(started);
  });

  it("une seule tâche en cours : en commencer une autre met la première en pause, son temps gardé", () => {
    let tasks = startIn([makeTask({ id: "a" }), makeTask({ id: "b" })], "a", T0);
    tasks = startIn(tasks, "b", T0 + 25 * MIN);
    expect(find(tasks, "a")).not.toHaveProperty("startedAt");
    expect(find(tasks, "a").timeSpent).toBe(25 * MIN);
    expect(find(tasks, "b").startedAt).toBe(T0 + 25 * MIN);
    expect(tasks.filter(isInProgress).map((t) => t.id)).toEqual(["b"]);
  });

  it("« J'en ai fait 40 % » : avancement 40, séance terminée", () => {
    const tasks = pauseIn(startIn([makeTask({ id: "a" })], "a", T0), "a", T0 + 10 * MIN, progressFromChoice("done", 40));
    expect(find(tasks, "a")).toMatchObject({ progress: 40, timeSpent: 10 * MIN });
    expect(isInProgress(find(tasks, "a"))).toBe(false);
  });

  it("« Il me reste 30 % » : enregistré comme 70 % fait (même champ)", () => {
    expect(progressFromChoice("left", 30)).toBe(70);
    expect(choiceFromProgress("left", 70)).toBe(30);
    expect(choiceFromProgress("done", 70)).toBe(70);
    const tasks = pauseIn(startIn([makeTask({ id: "a" })], "a", T0), "a", T0 + MIN, progressFromChoice("left", 30));
    expect(find(tasks, "a").progress).toBe(70);
  });

  it("temps cumulé sur plusieurs séances, séance en cours comprise", () => {
    let tasks = startIn([makeTask({ id: "a" })], "a", T0);
    tasks = pauseIn(tasks, "a", T0 + 20 * MIN);
    tasks = startIn(tasks, "a", T0 + 60 * MIN);
    expect(timeSpentOf(find(tasks, "a"), T0 + 75 * MIN)).toBe(35 * MIN);
    tasks = pauseIn(tasks, "a", T0 + 100 * MIN);
    expect(find(tasks, "a").timeSpent).toBe(60 * MIN);
    expect(timeSpentOf(find(tasks, "a"), T0 + 500 * MIN)).toBe(60 * MIN); // en pause : ne bouge plus
    expect(durationParts(65 * MIN)).toEqual({ hours: 1, minutes: 5 });
  });

  it("le temps continue de compter app fermée : relu plus tard, la séance dure toujours", () => {
    const saved = serializeTasks(startIn([makeTask({ id: "a" })], "a", T0));
    const reopened = parseStoredTasks(saved, T0 + 3 * 60 * MIN).tasks;
    expect(isInProgress(find(reopened, "a"))).toBe(true);
    expect(timeSpentOf(find(reopened, "a"), T0 + 3 * 60 * MIN)).toBe(3 * 60 * MIN);
  });

  it("terminer une tâche en cours : la séance s'arrête et son temps est gardé ; l'occurrence suivante repart de zéro", () => {
    const recurring = makeTask({
      id: "r",
      category: "INU",
      dueAt: T0,
      recurrence: { freq: "daily" },
      timeSpent: 5 * MIN,
    });
    const tasks = markDoneIn(startIn([recurring], "r", T0), "r", T0 + 10 * MIN, DEFAULT_SETTINGS);
    const done = find(tasks, "r");
    expect(done).toMatchObject({ isDone: true, timeSpent: 15 * MIN });
    expect(done).not.toHaveProperty("startedAt");
    const next = tasks.find((t) => t.id !== "r")!;
    expect(next).not.toHaveProperty("startedAt");
    expect(next).not.toHaveProperty("timeSpent");
  });

  it("« Commencer » alors qu'une autre tâche est en cours : « Où en es-tu ? » d'abord, rien ne commence", () => {
    const startTask = jest.fn();
    const tasks = startIn([makeTask({ id: "a" }), makeTask({ id: "b" })], "a", T0);
    expect(requestStart(tasks, "b", startTask)).toBe(false);
    expect(startTask).not.toHaveBeenCalled();
    expect(getStopRequest()).toEqual({ taskId: "a", thenStart: "b" });
    closeWorkSheet();
    expect(requestStart(tasks, "a", startTask)).toBe(true); // déjà la tâche en cours
    expect(requestStart([makeTask({ id: "c" })], "c", startTask)).toBe(true);
    expect(startTask).toHaveBeenCalledWith("c");
  });
});

describe("schéma v9", () => {
  beforeEach(() => AsyncStorage.clear());

  it("tâches en v8 : relues sans champ de travail, copie brute gardée avant la migration", async () => {
    const v8 = JSON.stringify({ schemaVersion: 8, tasks: [{ ...makeTask({ id: "a" }), progress: 40 }] });
    await AsyncStorage.setItem(STORAGE_KEY, v8);
    const [task] = await loadTasks();
    expect(TASKS_SCHEMA_VERSION).toBe(9);
    expect(task).not.toHaveProperty("startedAt");
    expect(task).not.toHaveProperty("timeSpent");
    expect(task.progress).toBe(40);
    expect(await AsyncStorage.getItem(backupKeyFor(8))).toBe(v8);
  });

  it("v9 relu à l'identique ; valeurs invalides écartées ; une tâche terminée n'est jamais en cours", () => {
    const tasks = [makeTask({ id: "a", startedAt: T0, timeSpent: 90 * MIN })];
    expect(parseStoredTasks(serializeTasks(tasks), T0).tasks).toEqual(tasks);
    const raw = JSON.stringify({
      schemaVersion: 9,
      tasks: [
        { ...makeTask({ id: "x" }), startedAt: "hier", timeSpent: -5 },
        { ...makeTask({ id: "y", isDone: true, completedAt: T0 }), startedAt: T0, timeSpent: 1000 },
      ],
    });
    const [x, y] = parseStoredTasks(raw, T0).tasks;
    expect(x).not.toHaveProperty("startedAt");
    expect(x).not.toHaveProperty("timeSpent");
    expect(y).not.toHaveProperty("startedAt");
    expect(y.timeSpent).toBe(1000);
  });

  it("sauvegarde et import gardent le temps passé", () => {
    const file = buildBackup(
      { tasks: [makeTask({ id: "a", timeSpent: 12 * MIN, progress: 30 })], settings: DEFAULT_SETTINGS, completions: [], reviewWeeks: [] },
      T0
    );
    expect((file.tasks as { schemaVersion: number }).schemaVersion).toBe(9);
    const parsed = parseBackup(JSON.stringify(file), T0 + 3 * 24 * 60 * MIN);
    expect(parsed.ok && parsed.backup.tasks[0]).toMatchObject({ timeSpent: 12 * MIN, progress: 30 });
  });

  // Revue 1.7.0, point 5
  it("import d'une sauvegarde faite pendant une tâche en cours : séance close à la date du fichier", () => {
    const file = buildBackup(
      { tasks: [makeTask({ id: "a", startedAt: T0, timeSpent: 12 * MIN })], settings: DEFAULT_SETTINGS, completions: [], reviewWeeks: [] },
      T0 + 30 * MIN
    );
    // Importé trois jours plus tard : les trois jours ne comptent pas
    const parsed = parseBackup(JSON.stringify(file), T0 + 3 * 24 * 60 * MIN);
    const [task] = parsed.ok ? parsed.backup.tasks : [];
    expect(task).not.toHaveProperty("startedAt");
    expect(task.timeSpent).toBe(42 * MIN);
    // Même règle pour une copie Drive ou la copie de secours (closeSessionsAt à leur date)
    expect(closeSessionsAt([makeTask({ id: "b", startedAt: T0 })], T0 + 5 * MIN)[0]).toMatchObject({ timeSpent: 5 * MIN });
  });

  it("fichier d'une version plus récente (v10) : refusé plutôt que mal lu", () => {
    const file = buildBackup({ tasks: [], settings: DEFAULT_SETTINGS, completions: [], reviewWeeks: [] }, T0);
    const newer = { ...file, tasks: { schemaVersion: 10, tasks: [] } };
    expect(parseBackup(JSON.stringify(newer), T0).ok).toBe(false);
  });
});

describe("synchronisation entre deux téléphones", () => {
  // Échange par le fichier synchronisé, comme l'app : modification locale (stampChanges),
  // fichier écrit, relu et fusionné par l'autre téléphone
  const send = (data: SyncData, at: number) => {
    const parsed = parseSyncFile(buildSyncFile(data, null, at), at);
    if (!parsed.ok) throw new Error("fichier illisible");
    return parsed.file.data;
  };
  const change = (data: SyncData, f: (tasks: Task[]) => Task[], at: number): SyncData => ({
    ...data,
    tasks: stampChanges(data.tasks, f(data.tasks), at),
  });

  it("commencée sur A, arrêtée sur B avec « il me reste 30 % » : A reçoit la pause, l'avancement et le temps", () => {
    let a: SyncData = { ...EMPTY_SYNC_DATA, tasks: [makeTask({ id: "t", modifiedAt: T0 - MIN })] };
    let b: SyncData = mergeData(EMPTY_SYNC_DATA, send(a, T0), T0);

    a = change(a, (tasks) => startIn(tasks, "t", T0), T0);
    expect(find(a.tasks, "t").modifiedAt).toBe(T0);
    b = mergeData(b, send(a, T0 + MIN), T0 + MIN);
    expect(isInProgress(find(b.tasks, "t"))).toBe(true);
    expect(currentTask(b.tasks)?.id).toBe("t");

    b = change(b, (tasks) => pauseIn(tasks, "t", T0 + 45 * MIN, progressFromChoice("left", 30)), T0 + 45 * MIN);
    a = mergeData(a, send(b, T0 + 46 * MIN), T0 + 46 * MIN);
    expect(find(a.tasks, "t")).toMatchObject({ progress: 70, timeSpent: 45 * MIN, modifiedAt: T0 + 45 * MIN });
    expect(isInProgress(find(a.tasks, "t"))).toBe(false);
  });

  it("une tâche commencée sur chaque téléphone : la plus récente est la tâche en cours, en commencer une autre met les deux en pause", () => {
    const base = [makeTask({ id: "x", modifiedAt: 1 }), makeTask({ id: "y", modifiedAt: 1 }), makeTask({ id: "z", modifiedAt: 1 })];
    const a = change({ ...EMPTY_SYNC_DATA, tasks: base }, (t) => startIn(t, "x", T0), T0);
    const b = change({ ...EMPTY_SYNC_DATA, tasks: base }, (t) => startIn(t, "y", T0 + MIN), T0 + MIN);
    const merged = mergeData(a, send(b, T0 + 2 * MIN), T0 + 2 * MIN);
    expect(currentTask(merged.tasks)?.id).toBe("y");
    const after = startIn(merged.tasks, "z", T0 + 10 * MIN);
    expect(after.filter(isInProgress).map((t) => t.id)).toEqual(["z"]);
    expect(find(after, "x").timeSpent).toBe(10 * MIN);
    expect(find(after, "y").timeSpent).toBe(9 * MIN);
  });
});

describe("useTasks : startTask et stopTask", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it("commencer puis arrêter : date de modification à jour, enregistré au format v9", async () => {
    await AsyncStorage.setItem(STORAGE_KEY, serializeTasks([makeTask({ id: "a", modifiedAt: 1 }), makeTask({ id: "b", modifiedAt: 1 })]));
    const now = jest.spyOn(Date, "now").mockReturnValue(T0);
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(() => result.current.startTask("a"));
    expect(find(result.current.tasks, "a")).toMatchObject({ startedAt: T0, modifiedAt: T0 });

    now.mockReturnValue(T0 + 30 * MIN);
    await act(() => result.current.startTask("b"));
    expect(find(result.current.tasks, "a")).toMatchObject({ timeSpent: 30 * MIN, modifiedAt: T0 + 30 * MIN });
    expect(result.current.tasks.filter(isInProgress).map((t) => t.id)).toEqual(["b"]);

    now.mockReturnValue(T0 + 50 * MIN);
    await act(() => result.current.stopTask("b", 60));
    expect(find(result.current.tasks, "b")).toMatchObject({ progress: 60, timeSpent: 20 * MIN, modifiedAt: T0 + 50 * MIN });

    await waitFor(async () => {
      const data = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY))!);
      expect(data.schemaVersion).toBe(9);
      expect(data.tasks.find((t: Task) => t.id === "b")).toMatchObject({ progress: 60, timeSpent: 20 * MIN });
    });
  });
});

// Revue 1.7.0, point 3
describe("après une synchronisation : une seule séance en cours", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it("x commencée ici, y commencée plus tard sur l'autre téléphone : x close à l'heure où y a commencé", async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      serializeTasks([makeTask({ id: "x", startedAt: T0, modifiedAt: T0 }), makeTask({ id: "y", modifiedAt: 1 })])
    );
    jest.spyOn(Date, "now").mockReturnValue(T0 + 60 * MIN);
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    const fromOther = makeTask({ id: "y", startedAt: T0 + 20 * MIN, modifiedAt: T0 + 20 * MIN });
    await act(async () => {
      await result.current.applySynced({ ...EMPTY_SYNC_DATA, tasks: [find(result.current.tasks, "x"), fromOther] });
    });
    const x = find(result.current.tasks, "x");
    expect(x).not.toHaveProperty("startedAt");
    expect(x.timeSpent).toBe(20 * MIN); // pas 60 min : le temps n'est pas compté deux fois
    expect(x.modifiedAt).toBe(automaticStamp(makeTask({ modifiedAt: T0 }), T0 + 20 * MIN));
    expect(result.current.tasks.filter(isInProgress).map((t) => t.id)).toEqual(["y"]);
  });

  it("le même résultat sur les deux téléphones, quel que soit l'ordre de la fusion", () => {
    const a = [makeTask({ id: "x", startedAt: T0, modifiedAt: T0 }), makeTask({ id: "y", modifiedAt: 1 })];
    const b = [makeTask({ id: "x", modifiedAt: 1 }), makeTask({ id: "y", startedAt: T0, modifiedAt: T0 })];
    const onA = closeOtherSessions(mergeData({ ...EMPTY_SYNC_DATA, tasks: a }, { ...EMPTY_SYNC_DATA, tasks: b }, T0).tasks);
    const onB = closeOtherSessions(mergeData({ ...EMPTY_SYNC_DATA, tasks: b }, { ...EMPTY_SYNC_DATA, tasks: a }, T0).tasks);
    const sorted = (tasks: Task[]) => [...tasks].sort((p, q) => p.id.localeCompare(q.id));
    expect(sorted(onA)).toEqual(sorted(onB));
    expect(onA.filter(isInProgress)).toHaveLength(1); // même début : choix fixe (identifiant)
  });
});
