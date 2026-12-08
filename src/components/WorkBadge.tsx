import Ionicons from "@expo/vector-icons/Ionicons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CategoryInfo } from "../constants/categories";
import { t } from "../i18n";
import { useTaskActions } from "../store/TasksContext";
import { fonts, TOUCH_SIZE, themedStyles, withAlpha } from "../theme";
import { Task } from "../types";
import { durationParts, isInProgress, timeSpentOf } from "../work";
import { askWhereYouAre, requestStart } from "../workControl";

// Durée lisible : « 1 h 5 min », « 12 min »
export function formatTimeSpent(ms: number): string {
  const { hours, minutes } = durationParts(ms);
  return t.work.duration(hours, minutes);
}

// Badge « En cours · 12 min » (carte, fiche)
export function WorkBadge({ task, category, now }: { task: Task; category: CategoryInfo; now: number }) {
  const text = `${t.work.inProgress} · ${formatTimeSpent(timeSpentOf(task, now))}`;
  return (
    <View style={[styles.badge, { backgroundColor: withAlpha(category.color, 0.16) }]} testID={`work-badge-${task.id}`}>
      <Ionicons name="play" size={11} color={category.textColor} />
      <Text style={[styles.badgeText, { color: category.textColor }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

// « Commencer » ou « J'arrête ici » selon l'état de la tâche ; compact : icône seule (carte)
export function WorkButton({
  task,
  category,
  compact = false,
  onBeforeSheet,
}: {
  task: Task;
  category: CategoryInfo;
  compact?: boolean;
  onBeforeSheet?: () => void; // une feuille « Où en es-tu ? » va s'ouvrir (fermer le panneau rapide)
}) {
  const { startTask, getTasksState } = useTaskActions();
  if (task.isDone) return null;
  const running = isInProgress(task);
  const label = running ? t.work.stopLabel(task.title) : t.work.startLabel(task.title);
  const onPress = () => {
    if (running) {
      onBeforeSheet?.();
      askWhereYouAre(task.id);
      return;
    }
    if (!requestStart(getTasksState().tasks, task.id, startTask)) onBeforeSheet?.();
  };
  const icon = running ? "pause" : "play";

  if (compact) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        hitSlop={4}
        style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
        testID={`work-button-${task.id}`}
      >
        <Ionicons name={running ? "pause-circle-outline" : "play-circle-outline"} size={24} color={category.textColor} />
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        running ? { borderColor: category.color } : { backgroundColor: category.color, borderColor: category.color },
        pressed && styles.pressed,
      ]}
      testID={`work-button-${task.id}`}
    >
      <Ionicons name={icon} size={16} color={running ? category.textColor : category.onColor} />
      <Text style={[styles.buttonText, { color: running ? category.textColor : category.onColor }]}>
        {running ? t.work.stop : t.work.start}
      </Text>
    </Pressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    badge: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 10,
      marginTop: 4,
    },
    badgeText: {
      fontFamily: fonts.bold,
      fontSize: 12,
    },
    icon: {
      width: 40,
      height: TOUCH_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    button: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      minHeight: TOUCH_SIZE,
      paddingHorizontal: 16,
      borderRadius: 14,
      borderWidth: 1.5,
    },
    buttonText: {
      fontFamily: fonts.bold,
      fontSize: 15,
    },
    pressed: {
      opacity: 0.6,
    },
  })
);
