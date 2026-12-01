import AsyncStorage from "@react-native-async-storage/async-storage";
import { Slot } from "expo-router";
import { act, fireEvent, renderRouter, screen, waitFor, within } from "expo-router/testing-library";
import { render } from "@testing-library/react-native";
import { router } from "expo-router";
import { Text } from "react-native";
import React from "react";
import { AccessibilityInfo, Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import QuadrantScreen from "../../app/quadrant/[category]";
import TaskSheet from "../../app/task";
import { CelebrationProvider } from "../celebration/CelebrationProvider";
import MatrixGrid from "../components/MatrixGrid";
import StillWorkingPrompt from "../components/StillWorkingPrompt";
import WorkSheet from "../components/WorkSheet";
import { CONFIRM_WINDOW_MS } from "../confirmDone";
import { serializeTasks } from "../migrations";
import { ConfirmDoneMode, DEFAULT_SETTINGS, saveSettings } from "../settings";
import { STORAGE_KEY } from "../storage";
import {
  TaskActions,
  TasksProvider,
  TasksState,
  useSettingsSelector,
  useTaskActions,
  useTasksSelector,
} from "../store/TasksContext";
import { expectFirstSync, markFirstSyncDone, resetFirstSyncForTests } from "../sync/firstSync";
import { resetTombstonesForTests } from "../sync/localChanges";
import { makeTask } from "../testing/makeTask";
import { METRICS } from "../testing/metrics";
import { Task } from "../types";
import { isInProgress } from "../work";
import { closeWorkSheet } from "../workControl";

// Commencer / J'arrête ici et confirmation avant de terminer (1.7), dans les écrans

jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: "success" },
  ImpactFeedbackStyle: { Light: "light", Medium: "medium" },
}));

jest.setTimeout(30000);

const MIN = 60 * 1000;
const T0 = new Date(2026, 10, 30, 9, 0).getTime();

let state: TasksState;
let actions: TaskActions;
function Grab() {
  state = useTasksSelector((s) => s);
  actions = useTaskActions();
  return null;
}
function Celebrations({ children }: { children: React.ReactNode }) {
  const enabled = useSettingsSelector((s) => s.celebrations);
  return <CelebrationProvider enabled={enabled}>{children}</CelebrationProvider>;
}
// Comme app/_layout.tsx : feuille « Où en es-tu ? » et question de la réouverture à la racine
function Layout() {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>
      <TasksProvider>
        <Grab />
        <Celebrations>
          <Slot />
          <WorkSheet />
          <StillWorkingPrompt />
        </Celebrations>
      </TasksProvider>
    </SafeAreaProvider>
  );
}
const task = (id: string) => state.tasks.find((t) => t.id === id)!;

let alert: jest.SpyInstance;
// Heure simulée : Date.now est de nouveau remplacé à chaque fois (le rendu avec le router le
// remplace aussi)
const setNow = (value: number) => jest.spyOn(Date, "now").mockReturnValue(value);
const pressAlertButton = async (label: string) => {
  const buttons = alert.mock.calls.at(-1)![2] as { text: string; onPress?: () => void }[];
  await act(async () => buttons.find((b) => b.text === label)!.onPress?.());
};

beforeEach(async () => {
  await AsyncStorage.clear();
  resetTombstonesForTests();
  closeWorkSheet();
  alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  setNow(T0);
  jest.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  resetFirstSyncForTests();
});

const TASKS = [
  makeTask({ id: "a", title: "Rapport", category: "UI" }),
  makeTask({ id: "b", title: "Courses", category: "UI" }),
];

const openQuadrant = async (tasks: Task[] = TASKS, confirmDone: ConfirmDoneMode = "double") => {
  await saveSettings({
    ...DEFAULT_SETTINGS,
    onboardingDone: true,
    remindersPromptDone: true,
    weeklyReview: false,
    celebrations: false,
    confirmDone,
  });
  await AsyncStorage.setItem(STORAGE_KEY, serializeTasks(tasks));
  await renderRouter({ _layout: Layout, "quadrant/[category]": QuadrantScreen }, { initialUrl: "/quadrant/UI" });
  await screen.findByText(tasks[0].title);
  // Réglages enregistrés relus par TasksProvider
  await act(async () => {});
};

describe("Commencer / J'arrête ici", () => {
  it("commencer depuis la carte : badge « En cours » ; « J'arrête ici » + « Il me reste 30 % » : 70 %, temps cumulé", async () => {
    await openQuadrant();
    await fireEvent.press(screen.getByRole("button", { name: "Commencer « Rapport »" }));
    expect(isInProgress(task("a"))).toBe(true);
    expect(within(screen.getByTestId("task-card-a")).getByText("En cours · 0 min")).toBeOnTheScreen();

    setNow(T0 + 40 * MIN);
    await fireEvent.press(screen.getByRole("button", { name: "Arrêter « Rapport » ici" }));
    const sheet = screen.getByTestId("work-sheet");
    expect(within(sheet).getByText("Où en es-tu ?")).toBeOnTheScreen();
    expect(within(sheet).getByText("Temps passé : 40 min")).toBeOnTheScreen();
    await fireEvent.press(within(sheet).getByRole("tab", { name: "Il me reste…" }));
    await fireEvent.press(within(sheet).getByRole("radio", { name: "Il me reste… 30 %" }));
    await fireEvent.press(within(sheet).getByTestId("work-save"));

    expect(screen.queryByTestId("work-sheet")).toBeNull();
    expect(task("a")).toMatchObject({ progress: 70, timeSpent: 40 * MIN });
    expect(isInProgress(task("a"))).toBe(false);
    expect(screen.queryByTestId("work-badge-a")).toBeNull();
    expect(within(screen.getByTestId("task-card-a")).getByTestId("progress-bar")).toHaveProp(
      "accessibilityValue",
      expect.objectContaining({ now: 70 })
    );
  });

  it("« J'en ai fait… » : la valeur choisie est enregistrée telle quelle ; fermer sans choisir ne change rien", async () => {
    await openQuadrant([makeTask({ id: "a", title: "Rapport", category: "UI", startedAt: T0 - 10 * MIN })]);
    await fireEvent.press(screen.getByRole("button", { name: "Arrêter « Rapport » ici" }));
    await fireEvent.press(within(screen.getByTestId("work-sheet")).getByRole("button", { name: "Fermer" }));
    expect(screen.queryByTestId("work-sheet")).toBeNull();
    expect(isInProgress(task("a"))).toBe(true);

    await fireEvent.press(screen.getByRole("button", { name: "Arrêter « Rapport » ici" }));
    const sheet = screen.getByTestId("work-sheet");
    await fireEvent.press(within(sheet).getByRole("radio", { name: "J'en ai fait… 40 %" }));
    await fireEvent.press(within(sheet).getByTestId("work-save"));
    expect(task("a")).toMatchObject({ progress: 40, timeSpent: 10 * MIN });
  });

  it("une seule tâche en cours : commencer une autre demande d'abord où en est la première", async () => {
    await openQuadrant();
    await fireEvent.press(screen.getByRole("button", { name: "Commencer « Rapport »" }));
    setNow(T0 + 15 * MIN);
    await fireEvent.press(screen.getByRole("button", { name: "Commencer « Courses »" }));

    const sheet = screen.getByTestId("work-sheet");
    expect(within(sheet).getByText("Rapport")).toBeOnTheScreen();
    expect(within(sheet).getByText("Avant de commencer « Courses », dis où tu en es de la tâche en cours.")).toBeOnTheScreen();
    expect(isInProgress(task("b"))).toBe(false); // rien ne commence avant la réponse

    await fireEvent.press(within(sheet).getByRole("radio", { name: "J'en ai fait… 50 %" }));
    await fireEvent.press(within(sheet).getByTestId("work-save"));
    expect(task("a")).toMatchObject({ progress: 50, timeSpent: 15 * MIN });
    expect(state.tasks.filter(isInProgress).map((t) => t.id)).toEqual(["b"]);
  });

  it("« Terminé » : la tâche est terminée normalement (journal), son temps gardé", async () => {
    await openQuadrant([makeTask({ id: "a", title: "Rapport", category: "UI", startedAt: T0 - 25 * MIN })]);
    await fireEvent.press(screen.getByRole("button", { name: "Arrêter « Rapport » ici" }));
    await fireEvent.press(screen.getByTestId("work-finish"));
    expect(task("a")).toMatchObject({ isDone: true, completedAt: T0, timeSpent: 25 * MIN });
    expect(task("a")).not.toHaveProperty("startedAt");
    await waitFor(() => expect(state.completions).toHaveLength(1));
  });

  it("panneau rapide : « Commencer » met la tâche en cours", async () => {
    await openQuadrant();
    await fireEvent(screen.getByTestId("task-card-a"), "longPress");
    const panel = screen.getByTestId("quick-panel");
    await fireEvent.press(within(panel).getByRole("button", { name: "Commencer « Rapport »" }));
    expect(isInProgress(task("a"))).toBe(true);
    expect(within(screen.getByTestId("quick-panel")).getByText("En cours · 0 min")).toBeOnTheScreen();
  });

  it("réouverture avec une tâche en cours : « Tu travailles toujours dessus ? », « J'ai arrêté » ouvre « Où en es-tu ? »", async () => {
    setNow(T0 + 2 * 60 * MIN);
    await openQuadrant([makeTask({ id: "a", title: "Rapport", category: "UI", startedAt: T0 })]);
    await waitFor(() =>
      expect(alert.mock.calls.at(-1)?.slice(0, 2)).toEqual(["Tu travailles toujours dessus ?", "« Rapport » est en cours depuis 2 h 0 min."])
    );
    await pressAlertButton("J'ai arrêté");
    expect(within(screen.getByTestId("work-sheet")).getByText("Temps passé : 2 h 0 min")).toBeOnTheScreen();
  });

  // Revue 1.7.0, point 4
  it("la question attend la première synchronisation, puis relit la tâche (arrêtée ailleurs : pas de question)", async () => {
    expectFirstSync(async () => true);
    setNow(T0 + 2 * 60 * MIN);
    await openQuadrant([makeTask({ id: "a", title: "Rapport", category: "UI", startedAt: T0, modifiedAt: T0 })]);
    await act(async () => {});
    expect(alert).not.toHaveBeenCalled();
    // La synchronisation apporte la version de l'autre téléphone : arrêtée à 70 %
    const stopped = makeTask({ id: "a", title: "Rapport", category: "UI", progress: 70, timeSpent: 45 * MIN, modifiedAt: T0 + 45 * MIN });
    await act(async () => {
      await actions.applySynced({ tasks: [stopped], deleted: [], completions: [], removedCompletions: [], reviewWeeks: [] });
    });
    await act(async () => markFirstSyncDone());
    expect(alert).not.toHaveBeenCalled();
    expect(task("a")).toMatchObject({ progress: 70, timeSpent: 45 * MIN });
  });

  it("aucune tâche en cours : pas de question à l'ouverture", async () => {
    await openQuadrant();
    expect(alert).not.toHaveBeenCalled();
  });
});

describe("fiche et matrice", () => {
  it("fiche : section « Travail » avec le temps passé et « Commencer »", async () => {
    await saveSettings({ ...DEFAULT_SETTINGS, onboardingDone: true, remindersPromptDone: true, weeklyReview: false });
    await AsyncStorage.setItem(STORAGE_KEY, serializeTasks([makeTask({ id: "a", title: "Rapport", timeSpent: 75 * MIN })]));
    // La fiche s'ouvre une fois les tâches lues, comme dans l'app
    await renderRouter({ _layout: Layout, index: () => <Text>Matrice</Text>, task: TaskSheet }, { initialUrl: "/" });
    await waitFor(() => expect(state.isLoaded).toBe(true));
    await act(async () => router.push("/task?id=a"));
    const section = await screen.findByTestId("work-section");
    expect(within(section).getByText("Temps passé : 1 h 15 min")).toBeOnTheScreen();
    await fireEvent.press(within(section).getByRole("button", { name: "Commencer « Rapport »" }));
    expect(within(screen.getByTestId("work-section")).getByText("En cours · 1 h 15 min")).toBeOnTheScreen();
  });

  it("matrice : la tâche en cours a son badge et passe en tête de l'aperçu", async () => {
    const tasks = [1, 2, 3].map((i) => makeTask({ id: `t${i}`, title: `Tâche ${i}` }));
    tasks.push(makeTask({ id: "w", title: "En train", startedAt: T0 }));
    await render(<MatrixGrid tasks={tasks} onOpenQuadrant={() => {}} />);
    expect(screen.getByTestId("matrix-work-w")).toBeOnTheScreen();
    expect(screen.getByText("En train")).toBeOnTheScreen();
    expect(screen.queryByText("Tâche 3")).toBeNull();
  });
});

describe("confirmation avant de terminer : cartes", () => {
  const circle = () => screen.getByTestId("task-check-a");

  it("double appui (par défaut) : le premier appui demande « Encore une fois », le second termine", async () => {
    await openQuadrant();
    await fireEvent.press(circle());
    expect(task("a").isDone).toBe(false);
    expect(within(screen.getByTestId("task-card-a")).getByText("Encore une fois pour terminer")).toBeOnTheScreen();
    expect(screen.getByTestId("task-check-armed-a")).toBeOnTheScreen();
    await fireEvent.press(circle());
    expect(task("a").isDone).toBe(true);
    expect(screen.getByText("Tâche terminée")).toBeOnTheScreen();
  });

  it("double appui expiré : après 3 s, retour à l'état normal et rien ne change", async () => {
    jest.useFakeTimers({ doNotFake: ["Date"] });
    await openQuadrant();
    await fireEvent.press(circle());
    setNow(T0 + CONFIRM_WINDOW_MS + 1);
    await act(async () => {
      jest.advanceTimersByTime(CONFIRM_WINDOW_MS + 1);
    });
    expect(screen.queryByText("Encore une fois pour terminer")).toBeNull();
    expect(task("a").isDone).toBe(false);
    // Nouvel appui : de nouveau « à confirmer », pas terminé
    await fireEvent.press(circle());
    expect(task("a").isDone).toBe(false);
    expect(screen.getByText("Encore une fois pour terminer")).toBeOnTheScreen();
  });

  it("deux cartes : un appui sur chacune ne termine rien", async () => {
    await openQuadrant();
    await fireEvent.press(circle());
    await fireEvent.press(screen.getByTestId("task-check-b"));
    expect(state.tasks.filter((t) => t.isDone)).toEqual([]);
  });

  // Revue 1.7.0, point 1
  it("« Oui » après que la tâche a été terminée ailleurs : elle reste terminée, une seule entrée au journal", async () => {
    await openQuadrant(TASKS, "dialog");
    await fireEvent.press(screen.getByTestId("task-check-a"));
    // Pendant la fenêtre : coche depuis un widget, une notification ou un autre téléphone
    await act(async () => actions.completeTask("a"));
    await pressAlertButton("Oui");
    expect(task("a").isDone).toBe(true);
    await waitFor(() => expect(state.completions).toHaveLength(1));
  });

  it("fenêtre de confirmation : « Terminer « Rapport » ? », Non ne change rien, Oui termine", async () => {
    await openQuadrant(TASKS, "dialog");
    await fireEvent.press(circle());
    expect(alert.mock.calls.at(-1)?.slice(0, 2)).toEqual(["Terminer « Rapport » ?", undefined]);
    await pressAlertButton("Non");
    expect(task("a").isDone).toBe(false);
    await fireEvent.press(circle());
    await pressAlertButton("Oui");
    expect(task("a").isDone).toBe(true);
  });

  it("appui simple : terminé tout de suite, comme avant", async () => {
    await openQuadrant(TASKS, "single");
    await fireEvent.press(circle());
    expect(task("a").isDone).toBe(true);
    expect(alert).not.toHaveBeenCalled();
  });

  it("action d'accessibilité « Terminer » et réouverture : directes", async () => {
    await openQuadrant();
    await fireEvent(screen.getByTestId("task-card-a"), "accessibilityAction", { nativeEvent: { actionName: "complete" } });
    expect(task("a").isDone).toBe(true);
    await fireEvent.press(screen.getByRole("button", { name: /^Terminées/ }));
    await fireEvent.press(circle());
    expect(task("a").isDone).toBe(false);
  });
});

describe("confirmation avant de terminer : panneau rapide", () => {
  const openPanel = async () => {
    await fireEvent(screen.getByTestId("task-card-a"), "longPress");
    return screen.getByTestId("quick-panel");
  };

  it("double appui : « Encore une fois pour terminer », puis terminé et le panneau se ferme", async () => {
    await openQuadrant();
    const panel = await openPanel();
    await fireEvent.press(within(panel).getByTestId("quick-complete"));
    expect(task("a").isDone).toBe(false);
    expect(within(screen.getByTestId("quick-panel")).getByText("Encore une fois pour terminer")).toBeOnTheScreen();
    await fireEvent.press(within(screen.getByTestId("quick-panel")).getByTestId("quick-complete"));
    expect(task("a").isDone).toBe(true);
    expect(screen.queryByTestId("quick-panel")).toBeNull();
    expect(screen.getByText("Tâche terminée")).toBeOnTheScreen();
  });

  it("fenêtre de confirmation et appui simple", async () => {
    await openQuadrant(TASKS, "dialog");
    let panel = await openPanel();
    await fireEvent.press(within(panel).getByTestId("quick-complete"));
    expect(alert.mock.calls.at(-1)?.slice(0, 2)).toEqual(["Terminer « Rapport » ?", undefined]);
    await pressAlertButton("Oui");
    expect(task("a").isDone).toBe(true);
    screen.unmount();

    await AsyncStorage.clear();
    await openQuadrant(TASKS, "single");
    panel = await openPanel();
    await fireEvent.press(within(panel).getByTestId("quick-complete"));
    expect(task("a").isDone).toBe(true);
  });
});

describe("bandeau « Annuler »", () => {
  it("visible 8 s après avoir terminé une tâche", async () => {
    jest.useFakeTimers({ doNotFake: ["Date"] });
    await openQuadrant(TASKS, "single");
    await fireEvent.press(screen.getByTestId("task-check-a"));
    await act(async () => {
      jest.advanceTimersByTime(7900);
    });
    expect(screen.getByRole("button", { name: "Annuler" })).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("button", { name: "Annuler" })).toBeNull();
  });

  // Revue 1.7.0, point 2
  it("avec un lecteur d'écran : 60 s au plus, et retiré si la tâche change ailleurs", async () => {
    jest.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(true);
    jest.useFakeTimers({ doNotFake: ["Date"] });
    await openQuadrant(TASKS, "single");
    await fireEvent.press(screen.getByTestId("task-check-a"));
    await act(async () => {
      jest.advanceTimersByTime(30 * 1000);
    });
    expect(screen.getByRole("button", { name: "Annuler" })).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(30 * 1000);
    });
    expect(screen.queryByRole("button", { name: "Annuler" })).toBeNull();

    // Terminée de nouveau, puis rouverte sur un autre téléphone : « Annuler » ne doit plus
    // pouvoir la terminer ou la rouvrir à contretemps
    await fireEvent.press(screen.getByTestId("task-check-b"));
    expect(screen.getByRole("button", { name: "Annuler" })).toBeOnTheScreen();
    setNow(Date.now() + 5000);
    await act(async () => actions.reopenTask("b"));
    expect(screen.queryByRole("button", { name: "Annuler" })).toBeNull();
    expect(task("b").isDone).toBe(false);
  });

  it("« Annuler » d'une fin rouvre seulement si la tâche est encore terminée", async () => {
    await openQuadrant(TASKS, "single");
    await fireEvent.press(screen.getByTestId("task-check-a"));
    // Rouverte puis terminée de nouveau dans la même milliseconde ailleurs (date inchangée)
    await act(async () => actions.reopenTask("a"));
    await fireEvent.press(screen.getByRole("button", { name: "Annuler" }));
    expect(task("a").isDone).toBe(false); // pas de bascule : rouvrir une tâche à faire ne fait rien
  });
});
