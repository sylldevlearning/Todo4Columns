import AsyncStorage from "@react-native-async-storage/async-storage";
import { requestWidgetUpdate } from "react-native-android-widget";
import { setLanguagePreference } from "../i18n";
import { parseStoredTasks, serializeTasks } from "../migrations";
import { ConfirmDoneMode, DEFAULT_SETTINGS, saveSettings } from "../settings";
import { STORAGE_KEY } from "../storage";
import { resetTombstonesForTests } from "../sync/localChanges";
import { makeTask } from "../testing/makeTask";
import { CONFIRM_WINDOW_MS, tapFromWidget, WIDGET_ARMED_KEY } from "../widgets/confirm";
import { setLiveApp } from "../widgets/liveApp";
import { COMPLETE_ACTION } from "../widgets/links";
import { renderWidget } from "../widgets/render";
import { widgetTaskHandler } from "../widgets/taskHandler";

// Double appui sur le rond d'un widget avant de cocher (1.7)

/* eslint-disable @typescript-eslint/no-require-imports */
declare const require: (id: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
const { buildWidgetTree } = require("react-native-android-widget/lib/commonjs/api/build-widget-tree");

jest.mock("react-native-android-widget", () => ({
  ...jest.requireActual("react-native-android-widget"),
  requestWidgetUpdate: jest.fn(async () => {}),
}));
const requestUpdate = requestWidgetUpdate as jest.Mock;

interface Node {
  props: Record<string, unknown>;
  children?: Node[];
}
const pick = (w: unknown) => (w && typeof w === "object" && "dark" in w ? (w as { dark: unknown }).dark : w);
const walk = (n: Node, out: Node[] = []) => {
  out.push(n);
  (n.children ?? []).forEach((c) => walk(c, out));
  return out;
};
const texts = (w: unknown) =>
  walk(buildWidgetTree(pick(w)) as Node).flatMap((x) => (typeof x.props?.text === "string" ? [x.props.text as string] : []));

const T0 = new Date(2026, 10, 30, 9, 0).getTime();
const SIZE = { width: 110, height: 200 };
const CHECK = { taskId: "t", stepId: null };

const setup = async (confirmDone: ConfirmDoneMode) => {
  await AsyncStorage.setItem(STORAGE_KEY, serializeTasks([makeTask({ id: "t", title: "À cocher", category: "UI" })]));
  await saveSettings({ ...DEFAULT_SETTINGS, confirmDone, weeklyReview: false });
};
const isDone = async () => parseStoredTasks(await AsyncStorage.getItem(STORAGE_KEY)).tasks[0].isDone;
const tap = (draw = jest.fn()) =>
  widgetTaskHandler({
    widgetInfo: { widgetName: "DoFirstDo", widgetId: 1, ...SIZE, screenInfo: {} as never },
    widgetAction: "WIDGET_CLICK",
    clickAction: COMPLETE_ACTION,
    clickActionData: CHECK,
    renderWidget: draw,
  });
// Dernier dessin du widget « Faire » demandé à Android
const lastDoWidget = () => {
  const call = requestUpdate.mock.calls.filter((c) => c[0].widgetName === "DoFirstDo").at(-1);
  return texts(call[0].renderWidget(SIZE));
};

beforeEach(async () => {
  await AsyncStorage.clear();
  resetTombstonesForTests();
  setLiveApp(null);
  setLanguagePreference("fr");
  requestUpdate.mockClear();
  jest.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("décision du premier et du second appui", () => {
  it("appui simple : coche tout de suite", async () => {
    expect(await tapFromWidget(CHECK, "single", T0)).toBe("check");
    expect(await AsyncStorage.getItem(WIDGET_ARMED_KEY)).toBeNull();
  });

  it.each(["double", "dialog"] as const)("%s : premier appui enregistré, second dans les 3 s : coche", async (mode) => {
    expect(await tapFromWidget(CHECK, mode, T0)).toEqual({ ...CHECK, at: T0 });
    expect(await tapFromWidget(CHECK, mode, T0 + CONFIRM_WINDOW_MS)).toBe("check");
    expect(await AsyncStorage.getItem(WIDGET_ARMED_KEY)).toBeNull();
  });

  it("second appui trop tard ou sur une autre ligne : de nouveau « à confirmer »", async () => {
    await tapFromWidget(CHECK, "double", T0);
    expect(await tapFromWidget(CHECK, "double", T0 + CONFIRM_WINDOW_MS + 1)).toEqual({ ...CHECK, at: T0 + CONFIRM_WINDOW_MS + 1 });
    expect(await tapFromWidget({ taskId: "autre", stepId: null }, "double", T0 + CONFIRM_WINDOW_MS + 2)).toMatchObject({
      taskId: "autre",
    });
  });
});

describe("gestionnaire des widgets", () => {
  it("double appui : le rond se remplit avec « Encore une fois pour terminer », le second appui coche", async () => {
    jest.useFakeTimers({ doNotFake: ["Date"] });
    await setup("double");
    const first = tap();
    await jest.advanceTimersByTimeAsync(0);
    expect(await isDone()).toBe(false);
    expect(lastDoWidget()).toEqual(["Faire", "  1", "Encore une fois pour terminer"]);

    const draw = jest.fn();
    await tap(draw);
    expect(await isDone()).toBe(true);
    expect(texts(draw.mock.calls[0][0])).toEqual(["Faire", "  0", "Rien à faire maintenant"]);
    await jest.advanceTimersByTimeAsync(CONFIRM_WINDOW_MS);
    await first;
  });

  it("double appui expiré : après 3 s, la ligne revient comme avant et rien n'est coché", async () => {
    jest.useFakeTimers({ doNotFake: ["Date"] });
    await setup("double");
    const first = tap();
    await jest.advanceTimersByTimeAsync(0);
    requestUpdate.mockClear();
    jest.spyOn(Date, "now").mockReturnValue(Date.now() + CONFIRM_WINDOW_MS + 1);
    await jest.advanceTimersByTimeAsync(CONFIRM_WINDOW_MS);
    await first;
    expect(lastDoWidget()).toEqual(["Faire", "  1", "À cocher"]);
    expect(await isDone()).toBe(false);
    expect(await AsyncStorage.getItem(WIDGET_ARMED_KEY)).toBeNull();
  });

  it("fenêtre de confirmation : un widget ne peut pas en ouvrir, double appui aussi", async () => {
    jest.useFakeTimers({ doNotFake: ["Date"] });
    await setup("dialog");
    const first = tap();
    await jest.advanceTimersByTimeAsync(0);
    expect(await isDone()).toBe(false);
    await tap();
    expect(await isDone()).toBe(true);
    await jest.advanceTimersByTimeAsync(CONFIRM_WINDOW_MS);
    await first;
  });

  it("appui simple : coché au premier appui, comme avant", async () => {
    await setup("single");
    await tap();
    expect(await isDone()).toBe(true);
  });

  it("app ouverte : le second appui passe par ses actions", async () => {
    jest.useFakeTimers({ doNotFake: ["Date"] });
    await setup("double");
    const completeTask = jest.fn();
    setLiveApp({ isReady: () => true, completeTask, completeStep: jest.fn() });
    const first = tap();
    await jest.advanceTimersByTimeAsync(0);
    expect(completeTask).not.toHaveBeenCalled();
    await tap();
    expect(completeTask).toHaveBeenCalledWith("t");
    await jest.advanceTimersByTimeAsync(CONFIRM_WINDOW_MS);
    await first;
  });

  it("rendu : seule la ligne « à confirmer » change ; « Aujourd'hui » aussi", () => {
    const tasks = [makeTask({ id: "t", title: "À cocher" }), makeTask({ id: "u", title: "Autre" })];
    const source = { tasks, settings: DEFAULT_SETTINGS, now: T0, armed: CHECK };
    expect(texts(renderWidget("DoFirstDo", SIZE, source))).toEqual(["Faire", "  2", "Encore une fois pour terminer", "Autre"]);
    const today = [makeTask({ id: "t", title: "Échéance", category: "INU", dueAt: T0 + 60 * 60 * 1000 })];
    expect(texts(renderWidget("DoFirstToday", { width: 320, height: 200 }, { ...source, tasks: today }))).toContain(
      "Encore une fois pour terminer"
    );
  });
});
