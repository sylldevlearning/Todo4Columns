import Ionicons from "@expo/vector-icons/Ionicons";
import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCelebration } from "../celebration/CelebrationProvider";
import { CATEGORY_BY_KEY } from "../constants/categories";
import { useNow } from "../hooks/useNow";
import { t, useLanguage } from "../i18n";
import { isAutoProgress, PROGRESS_VALUES, taskProgress } from "../progress";
import { useTaskActions, useTasksSelector } from "../store/TasksContext";
import { colors, fonts, TOUCH_SIZE, themedStyles, useScheme, withAlpha } from "../theme";
import { choiceFromProgress, progressFromChoice, ProgressSide, timeSpentOf } from "../work";
import { Task } from "../types";
import { closeWorkSheet, StopRequest, useStopRequest } from "../workControl";
import { formatTimeSpent } from "./WorkBadge";

// Feuille « Où en es-tu ? » : « J'arrête ici » met la tâche en pause avec son avancement, donné en
// « J'en ai fait… » ou « Il me reste… » (le même champ progress : il reste 30 % = 70 % fait) ;
// « Terminé » la termine normalement (célébration, journal). Fermée sans choix : rien ne change,
// la tâche reste en cours. Avec des étapes, l'avancement suit les étapes (pas de choix).
export default function WorkSheet() {
  useScheme();
  useLanguage();
  const request = useStopRequest();
  const task = useTasksSelector(({ tasks }) => (request ? tasks.find((x) => x.id === request.taskId) : undefined));

  // Tâche supprimée ou terminée entre-temps : la feuille se ferme
  const gone = request !== null && (!task || task.isDone);
  useEffect(() => {
    if (gone) closeWorkSheet();
  }, [gone]);
  if (!request || !task || task.isDone) return null;
  // Monté à chaque ouverture : heure et avancement relus à ce moment
  return <Sheet key={`${request.taskId}-${request.thenStart}`} request={request} task={task} />;
}

function Sheet({ request, task }: { request: StopRequest; task: Task }) {
  const nextTitle = useTasksSelector(({ tasks }) =>
    request.thenStart ? tasks.find((x) => x.id === request.thenStart)?.title ?? null : null
  );
  const { stopTask, startTask, completeTask } = useTaskActions();
  const { celebrate } = useCelebration();
  const insets = useSafeAreaInsets();
  const now = useNow();
  // On repart de l'avancement enregistré, côté « J'en ai fait… »
  const [side, setSide] = useState<ProgressSide>("done");
  const [progress, setProgress] = useState(() => taskProgress(task) ?? 0);

  const category = CATEGORY_BY_KEY[task.category];
  const auto = isAutoProgress(task);
  const then = () => {
    if (request.thenStart) startTask(request.thenStart);
  };
  const save = () => {
    closeWorkSheet();
    stopTask(task.id, auto ? undefined : progress);
    then();
  };
  const finish = () => {
    closeWorkSheet();
    completeTask(task.id); // la séance s'arrête et son temps est gardé (markDoneIn)
    celebrate(task.category);
    then();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={closeWorkSheet}>
      <Pressable style={styles.backdrop} onPress={closeWorkSheet} accessibilityLabel={t.progress.close} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]} accessibilityViewIsModal testID="work-sheet">
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {t.work.sheetTitle}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t.progress.close} onPress={closeWorkSheet} style={styles.close}>
            <Ionicons name="close" size={22} color={colors.textMuted} />
          </Pressable>
        </View>
        <Text style={styles.taskTitle} numberOfLines={2}>
          {task.title}
        </Text>
        {nextTitle !== null && <Text style={styles.hint}>{t.work.switching(nextTitle)}</Text>}
        <Text style={styles.hint}>{t.work.timeSpent(formatTimeSpent(timeSpentOf(task, now)))}</Text>

        {auto ? (
          <Text style={styles.hint}>
            {t.work.stepsHint} {t.progress.value(taskProgress(task) ?? 0)}
          </Text>
        ) : (
          <>
            <View style={styles.tabs} accessibilityRole="tablist">
              {(["done", "left"] as const).map((s) => (
                <Pressable
                  key={s}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: side === s }}
                  onPress={() => setSide(s)}
                  style={[styles.tab, side === s && { backgroundColor: category.color }]}
                >
                  <Text style={[styles.tabText, side === s && { color: category.onColor }]}>
                    {s === "done" ? t.work.done : t.work.left}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.values} accessibilityRole="radiogroup">
              {PROGRESS_VALUES.map((value) => {
                const selected = choiceFromProgress(side, progress) === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${side === "done" ? t.work.done : t.work.left} ${t.progress.value(value)}`}
                    onPress={() => setProgress(progressFromChoice(side, value))}
                    style={[styles.value, selected && { backgroundColor: category.color, borderColor: category.color }]}
                  >
                    <Text style={[styles.valueText, selected && { color: category.onColor }]}>{t.progress.value(value)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={finish}
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            testID="work-finish"
          >
            <Ionicons name="checkmark" size={18} color={colors.text} />
            <Text style={styles.secondaryText}>{t.work.finished}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={save}
            style={({ pressed }) => [styles.primary, { backgroundColor: category.color }, pressed && styles.pressed]}
            testID="work-save"
          >
            <Text style={[styles.primaryText, { color: category.onColor }]}>{t.work.save}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.backdrop,
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingTop: 16,
      paddingHorizontal: 20,
      gap: 10,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
    },
    title: {
      flex: 1,
      fontFamily: fonts.extrabold,
      fontSize: 19,
      color: colors.text,
    },
    close: {
      width: TOUCH_SIZE,
      height: TOUCH_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    taskTitle: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.text,
    },
    hint: {
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.textMuted,
    },
    tabs: {
      flexDirection: "row",
      gap: 8,
      padding: 4,
      borderRadius: 14,
      backgroundColor: withAlpha(colors.overlay, 0.06),
    },
    tab: {
      flex: 1,
      minHeight: TOUCH_SIZE,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 8,
    },
    tabText: {
      fontFamily: fonts.bold,
      fontSize: 14,
      color: colors.text,
      textAlign: "center",
    },
    values: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    value: {
      minWidth: 58,
      minHeight: TOUCH_SIZE,
      paddingHorizontal: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    valueText: {
      fontFamily: fonts.bold,
      fontSize: 14,
      color: colors.text,
    },
    actions: {
      flexDirection: "row",
      gap: 10,
      marginTop: 6,
    },
    secondary: {
      flex: 1,
      flexDirection: "row",
      gap: 6,
      minHeight: TOUCH_SIZE,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryText: {
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.text,
    },
    primary: {
      flex: 1,
      minHeight: TOUCH_SIZE,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryText: {
      fontFamily: fonts.extrabold,
      fontSize: 15,
    },
    pressed: {
      opacity: 0.7,
    },
  })
);
