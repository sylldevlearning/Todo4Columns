import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useCelebration } from "../../src/celebration/CelebrationProvider";
import { SafeAreaView } from "react-native-safe-area-context";
import Fab from "../../src/components/Fab";
import IconButton from "../../src/components/IconButton";
import InfoButton from "../../src/components/InfoButton";
import TaskCard from "../../src/components/TaskCard";
import TaskMenu from "../../src/components/TaskMenu";
import TimerModal from "../../src/components/TimerModal";
import UndoBanner from "../../src/components/UndoBanner";
import TaskQuickPanel from "../../src/components/TaskQuickPanel";
import { CATEGORY_BY_KEY, isCategory } from "../../src/constants/categories";
import { offerToFinishAfterStep } from "../../src/finishPrompt";
import { useNow } from "../../src/hooks/useNow";
import { useScreenReader } from "../../src/hooks/useScreenReader";
import { useStableCallback } from "../../src/hooks/useStableCallback";
import { RemovedTask } from "../../src/hooks/useTasks";
import { t, useLanguage } from "../../src/i18n";
import { pickReminderFields } from "../../src/reminders";
import { sameReminderSettings, Settings } from "../../src/settings";
import { stepsOf } from "../../src/steps";
import { sameItems } from "../../src/store/selectableStore";
import {
  useSettingsSelector,
  useTaskActions,
  useTasksSelector,
} from "../../src/store/TasksContext";
import { colors, fonts, TOUCH_SIZE, themedStyles, useScheme } from "../../src/theme";
import { modifiedAtOf } from "../../src/sync/merge";
import { Task } from "../../src/types";

// Bandeau « Annuler » : 8 s (1.7, 5 s avant) ; 60 s avec un lecteur d'écran (le temps de l'atteindre)
const UNDO_DELAY_MS = 8000;
const UNDO_SCREEN_READER_MS = 60 * 1000;

interface Undo {
  message: string;
  run: () => void;
  // Tâche concernée : modifiée ailleurs après l'action (synchronisation, widget, notification,
  // fiche), le bandeau est retiré, « Annuler » agirait sur une autre version
  taskId: string | null;
  at: number; // moment de l'action
}

// Lignes de la liste : tâches à faire (ou message vide), puis section « Terminées »
type Row =
  | { kind: "task"; task: Task }
  | { kind: "empty" }
  | { kind: "doneHeader" };

const rowKey = (row: Row) => (row.kind === "task" ? row.task.id : row.kind);

const Separator = () => <View style={styles.separator} />;

const allSettings = (settings: Settings) => settings;

// Liste des tâches d'un quadrant
export default function QuadrantScreen() {
  useScheme(); // redessiné quand le thème change
  useLanguage(); // textes mis à jour quand la langue change
  const { category: param } = useLocalSearchParams<{ category: string }>();
  const key = isCategory(param) ? param : null;
  const store = useTaskActions();
  // Tâches de ce quadrant seulement : une modification ailleurs ne re-rend pas cet écran
  const tasks = useTasksSelector(
    ({ tasks }) => tasks.filter((t) => t.category === key && t.archivedAt === null),
    sameItems
  );
  // Les cartes n'utilisent que les réglages des rappels : les autres ne les re-rendent pas
  const settings = useSettingsSelector(allSettings, sameReminderSettings);
  const celebration = useCelebration();
  const [menuTaskId, setMenuTaskId] = useState<string | null>(null);
  const [timerTaskId, setTimerTaskId] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [undo, setUndo] = useState<Undo | null>(null);
  const now = useNow();
  const undoTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const screenReader = useScreenReader();
  const screenReaderRef = useRef(screenReader);
  screenReaderRef.current = screenReader;

  useEffect(
    () => () => {
      if (undoTimeout.current) clearTimeout(undoTimeout.current);
    },
    []
  );

  // Bandeau « Annuler » visible 8 s, ou 60 s avec un lecteur d'écran ; une nouvelle action
  // remplace la précédente
  const offerUndo = (message: string, run: () => void, taskId: string | null = null) => {
    if (undoTimeout.current) clearTimeout(undoTimeout.current);
    setUndo({ message, run, taskId, at: Date.now() });
    undoTimeout.current = setTimeout(
      () => setUndo(null),
      screenReaderRef.current ? UNDO_SCREEN_READER_MS : UNDO_DELAY_MS
    );
  };
  // Tâche modifiée depuis l'action (ou supprimée) : le bandeau n'a plus lieu d'être
  const undoStale = useTasksSelector(({ tasks: all }) => {
    if (!undo || undo.taskId === null) return false;
    const task = all.find((x) => x.id === undo.taskId);
    return !task || modifiedAtOf(task) > undo.at;
  });
  useEffect(() => {
    if (undoStale) setUndo(null);
  }, [undoStale]);

  const restoreLater = (removed: RemovedTask[]) => () => store.restoreTasks(removed);

  // État actuel d'une tâche, relu au moment de l'action (une confirmation a pu laisser passer
  // une synchronisation, une coche depuis un widget ou une notification)
  const current = (id: string) => store.getTasksState().tasks.find((x) => x.id === id);

  // Terminer (cercle confirmé, panneau rapide, glissement) : sans effet si la tâche est déjà
  // terminée. « Annuler » la rouvre seulement si elle l'est encore.
  const handleComplete = useStableCallback((id: string, anchor?: View | null) => {
    const task = current(id);
    if (!task || task.isDone) return;
    store.completeTask(id);
    // « Annuler » fait disparaître la célébration
    const celebrationId = celebration.celebrate(task.category, anchor);
    offerUndo(
      t.undo.completed,
      () => {
        if (celebrationId !== null) celebration.dismiss(celebrationId);
        store.reopenTask(id);
      },
      id
    );
  });

  // Actions des cartes : identité fixe pour que seules les cartes modifiées se re-rendent.
  // Rouvrir une tâche terminée ; sinon, la terminer. « Annuler » d'une réouverture ne termine que
  // si la tâche est encore à faire.
  const handleToggle = useStableCallback((id: string, anchor?: View | null) => {
    const task = current(id);
    if (!task) return;
    if (!task.isDone) return handleComplete(id, anchor);
    store.reopenTask(id);
    offerUndo(t.undo.reopened, () => store.completeTask(id), id);
  });

  // Étape cochée depuis la carte : petite célébration et « Annuler ». La dernière propose de
  // terminer la tâche, avec la célébration complète et « Annuler », comme la coche de la tâche.
  const handleCheckStep = useStableCallback((taskId: string, stepId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || stepsOf(task).every((s) => s.id !== stepId || s.done)) return;
    store.toggleStep(taskId, stepId);
    const stepCelebration = celebration.celebrateStep(task.category);
    offerUndo(
      t.undo.stepDone,
      () => {
        if (stepCelebration !== null) celebration.dismiss(stepCelebration);
        store.toggleStep(taskId, stepId);
      },
      taskId
    );
    offerToFinishAfterStep(stepsOf(task), stepId, () => handleComplete(taskId));
  });

  // Panneau rapide (appui long) : une étape cochée passe par le même chemin que depuis la carte ;
  // décochée, simple « Annuler »
  const [quickTaskId, setQuickTaskId] = useState<string | null>(null);
  const handleQuickStep = useStableCallback((taskId: string, stepId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    const step = task && stepsOf(task).find((s) => s.id === stepId);
    if (!task || !step) return;
    if (!step.done) return handleCheckStep(taskId, stepId);
    store.toggleStep(taskId, stepId);
    offerUndo(t.progress.stepUnchecked, () => store.toggleStep(taskId, stepId));
  });
  const handleSetProgress = useStableCallback((taskId: string, percent: number) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || (task.progress ?? 0) === percent) return;
    const previous = task.progress ?? null;
    store.updateTask(taskId, { progress: percent });
    offerUndo(t.progress.changed(percent), () => store.updateTask(taskId, { progress: previous }));
  });

  const handleDelete = useStableCallback((id: string) => {
    offerUndo(t.undo.deleted(1), restoreLater(store.removeTask(id)));
  });

  const openEdit = useStableCallback((id: string) =>
    router.push({ pathname: "/task", params: { id } })
  );

  const handleSnooze = useStableCallback((id: string) => {
    const previous = tasks.find((t) => t.id === id)?.snoozedUntil ?? null;
    store.snoozeTask(id);
    store.requestNotificationPermission().catch(() => {});
    offerUndo(t.undo.snoozed, () => store.setSnoozedUntil(id, previous));
  });

  const handleMoveToDo = useStableCallback((id: string) => {
    const before = tasks.find((t) => t.id === id);
    store.moveTask(id, "UI");
    if (before) {
      offerUndo(t.undo.movedToDo, () =>
        store.updateTask(id, { category: before.category, ...pickReminderFields(before) })
      );
    }
  });

  if (!isCategory(param)) return <Redirect href="/" />;
  const category = CATEGORY_BY_KEY[param];

  const openTasks = tasks.filter((t) => !t.isDone);
  const doneTasks = tasks.filter((t) => t.isDone);
  const menuTask = tasks.find((t) => t.id === menuTaskId) ?? null;

  const handleClearDone = () => {
    const removed = store.clearDone(category.key);
    if (removed.length > 0) {
      offerUndo(t.undo.deleted(removed.length), restoreLater(removed));
    }
  };

  const cardProps = {
    category,
    onToggleDone: handleToggle,
    onComplete: handleComplete,
    onDelete: handleDelete,
    onPress: openEdit,
    onOpenMenu: setMenuTaskId,
    onSnooze: handleSnooze,
    onMoveToDo: handleMoveToDo,
    onCheckStep: handleCheckStep,
    onLongPress: setQuickTaskId,
    settings,
    now,
  };

  const rows: Row[] = [
    ...(openTasks.length === 0
      ? [{ kind: "empty" } as const]
      : openTasks.map((task) => ({ kind: "task", task }) as const)),
    ...(doneTasks.length > 0 ? [{ kind: "doneHeader" } as const] : []),
    ...(showDone ? doneTasks.map((task) => ({ kind: "task", task }) as const) : []),
  ];

  const renderRow = ({ item }: { item: Row }) => {
    if (item.kind === "task") return <TaskCard task={item.task} {...cardProps} />;
    if (item.kind === "empty") return <Text style={styles.empty}>{t.quadrant.empty}</Text>;
    return (
      <View style={styles.doneHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showDone }}
          onPress={() => setShowDone((v) => !v)}
          style={styles.doneToggle}
        >
          <Text style={styles.doneTitle}>{t.quadrant.done(doneTasks.length)}</Text>
          <Ionicons
            name={showDone ? "chevron-up" : "chevron-down"}
            size={18}
            color={colors.textMuted}
          />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={handleClearDone} style={styles.clearButton}>
          <Text style={styles.clearText}>{t.quadrant.clearDone}</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <IconButton icon="chevron-back" label={t.common.back} onPress={() => router.back()} />
        <View style={styles.headerText}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.title, { color: category.textColor }]}
              accessibilityRole="header"
            >
              {category.name}
            </Text>
            <InfoButton info={category.key} />
          </View>
          <Text style={styles.subtitle}>
            {t.quadrant.subtitle(category.axisLabel, openTasks.length)}
          </Text>
        </View>
      </View>

      {/* Liste virtualisée : seules les cartes proches de l'écran sont rendues */}
      <FlatList
        data={rows}
        keyExtractor={rowKey}
        renderItem={renderRow}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={styles.list}
        // Le découpage natif des vues hors écran peut faire disparaître des cartes animées
        removeClippedSubviews={false}
      />

      {undo && quickTaskId === null && (
        <UndoBanner
          message={undo.message}
          onUndo={() => {
            undo.run();
            setUndo(null);
          }}
        />
      )}

      <Fab
        label={t.quadrant.newTaskIn(category.name)}
        color={category.color}
        iconColor={category.onColor}
        onPress={() =>
          router.push({ pathname: "/task", params: { category: category.key } })
        }
      />

      <TaskQuickPanel
        task={tasks.find((t) => t.id === quickTaskId) ?? null}
        category={category}
        onToggleStep={handleQuickStep}
        onSetProgress={handleSetProgress}
        // Terminée depuis le panneau : il se ferme, la célébration et « Annuler » s'affichent dessous
        onComplete={(id) => {
          setQuickTaskId(null);
          handleComplete(id);
        }}
        onClose={() => setQuickTaskId(null)}
        undo={
          undo && {
            message: undo.message,
            onUndo: () => {
              undo.run();
              setUndo(null);
            },
          }
        }
      />

      <TaskMenu
        task={menuTask}
        onClose={() => setMenuTaskId(null)}
        onMove={(id, target) => {
          const before = tasks.find((t) => t.id === id);
          setMenuTaskId(null);
          store.moveTask(id, target);
          if (before) {
            // L'annulation remet aussi les rappels tels qu'ils étaient
            offerUndo(t.undo.movedTo(CATEGORY_BY_KEY[target].name), () =>
              store.updateTask(id, {
                category: before.category,
                ...pickReminderFields(before),
              })
            );
          }
        }}
        onTimer={(id) => {
          setMenuTaskId(null);
          setTimerTaskId(id);
        }}
      />

      <TimerModal
        visible={timerTaskId !== null}
        color={category.color}
        onColor={category.onColor}
        onCancel={() => setTimerTaskId(null)}
        onValidate={(minutes) => {
          if (timerTaskId) {
            store.startTimer(timerTaskId, minutes);
            store.requestNotificationPermission().catch(() => {});
          }
          setTimerTaskId(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 8,
      paddingTop: 8,
      paddingBottom: 12,
      gap: 4,
    },
    headerText: {
      flex: 1,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
    },
    title: {
      fontFamily: fonts.extrabold,
      fontSize: 28,
    },
    subtitle: {
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.textMuted,
    },
    list: {
      paddingHorizontal: 16,
      paddingBottom: 180, // place pour le bandeau et le bouton flottant
    },
    separator: {
      height: 10,
    },
    empty: {
      fontFamily: fonts.regular,
      fontSize: 15,
      color: colors.textMuted,
      textAlign: "center",
      paddingVertical: 32,
    },
    doneHeader: {
      marginTop: 16,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    doneToggle: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: TOUCH_SIZE,
      paddingRight: 8,
    },
    doneTitle: {
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.textMuted,
    },
    clearButton: {
      minHeight: TOUCH_SIZE,
      justifyContent: "center",
      paddingHorizontal: 8,
    },
    clearText: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.danger,
    },
  })
);
