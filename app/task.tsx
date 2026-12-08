import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { t, useLanguage } from "../src/i18n";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCelebration } from "../src/celebration/CelebrationProvider";
import TaskForm, { TaskFormValues } from "../src/components/TaskForm";
import { useWindowOpen } from "../src/appWindows";
import { CATEGORY_BY_KEY, isCategory } from "../src/constants/categories";
import InfoButton from "../src/components/InfoButton";
import { formatTimeSpent, WorkBadge, WorkButton } from "../src/components/WorkBadge";
import { useNow } from "../src/hooks/useNow";
import { Task } from "../src/types";
import { isInProgress, timeSpentOf } from "../src/work";
import { useFocusedFieldScroll } from "../src/hooks/useFocusedFieldScroll";
import { openSystemSettings } from "../src/notifications/setup";
import { usePermissionState } from "../src/notifications/usePermissionState";
import { hasReminder } from "../src/reminders";
import { useSettings, useTaskActions, useTasksSelector } from "../src/store/TasksContext";
import { colors, fonts, themedStyles, useScheme } from "../src/theme";

// Fiche (formSheet) de création ou de modification d'une tâche
// Paramètres : id (modification) ou category (création depuis un quadrant)
export default function TaskSheet() {
  useScheme(); // redessiné quand le thème change
  useLanguage(); // textes mis à jour quand la langue change
  // voice : appui long sur « + » de la matrice, la dictée démarre à l'ouverture
  const { id, category, voice } = useLocalSearchParams<{ id?: string; category?: string; voice?: string }>();
  const { addTask, updateTask, completeTask, requestNotificationPermission, updateSettings, getSettings } =
    useTaskActions();
  const { celebrate } = useCelebration();
  const settings = useSettings();
  // Seulement la tâche modifiée : les autres changements ne re-rendent pas la fiche
  const task = useTasksSelector(({ tasks }) => (id ? tasks.find((t) => t.id === id) : undefined));
  const [permission] = usePermissionState();
  const insets = useSafeAreaInsets();
  const { scrollRef, contentRef, keyboardHeight, onTouchEnd } = useFocusedFieldScroll();
  // Fiche ouverte : pas de demande d'avis par-dessus
  useWindowOpen("taskSheet");
  const missing = id !== undefined && task === undefined;

  // Tâche supprimée entre-temps : on ferme la fiche
  useEffect(() => {
    if (missing) router.back();
  }, [missing]);
  if (missing) return null;

  const submit = (values: TaskFormValues) => {
    if (task) updateTask(task.id, values);
    else addTask(values);
    // Premier rappel : c'est le moment de demander l'autorisation
    if (hasReminder(values.category, values, values.steps)) {
      requestNotificationPermission().catch(() => {});
    }
    router.back();
  };

  // Dernière étape cochée puis « Terminer » : la tâche est enregistrée et terminée, la fiche se
  // ferme et la célébration complète se joue sur l'écran d'en dessous
  const complete = (values: TaskFormValues) => {
    if (!task) return;
    updateTask(task.id, values);
    completeTask(task.id);
    router.back();
    celebrate(values.category);
  };

  return (
    // Glissement des étapes : la fiche a sa propre racine de gestes (feuille native)
    <GestureHandlerRootView style={styles.root}>
      <ScrollView
        ref={scrollRef}
        testID="task-sheet"
        style={styles.sheet}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 + keyboardHeight }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View ref={contentRef} onTouchEnd={onTouchEnd}>
          {task && <WorkSection task={task} />}
          <TaskForm
            task={task}
            initialCategory={isCategory(category) ? category : undefined}
            autoStartVoice={!id && voice === "1"}
            settings={settings}
            notificationsDenied={permission === "denied"}
            onOpenSettings={openSystemSettings}
            onEditQuietHours={() =>
              router.push({ pathname: "/settings", params: { section: "quietHours" } })
            }
            onDisableQuietHours={() => updateSettings({ ...getSettings(), quietHoursEnabled: false })}
            onSubmit={submit}
            onComplete={complete}
          />
        </View>
      </ScrollView>
    </GestureHandlerRootView>
  );
}

// Travail sur la tâche : en cours ou non, temps passé, « Commencer » / « J'arrête ici »
function WorkSection({ task }: { task: Task }) {
  const now = useNow();
  const category = CATEGORY_BY_KEY[task.category];
  const spent = timeSpentOf(task, now);
  if (task.isDone && spent === 0) return null;
  return (
    <View style={styles.work} testID="work-section">
      <View style={styles.workHeader}>
        <Text style={styles.workTitle}>{t.work.section}</Text>
        <InfoButton info="work" />
      </View>
      {isInProgress(task) ? (
        <WorkBadge task={task} category={category} now={now} />
      ) : (
        spent > 0 && <Text style={styles.workSpent}>{t.work.timeSpent(formatTimeSpent(spent))}</Text>
      )}
      {!task.isDone && (
        <View style={styles.workButton}>
          <WorkButton task={task} category={category} />
        </View>
      )}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    root: {
      flex: 1,
    },
    work: {
      marginBottom: 20,
      gap: 6,
    },
    workHeader: {
      flexDirection: "row",
      alignItems: "center",
    },
    workTitle: {
      fontFamily: fonts.bold,
      fontSize: 14,
      color: colors.text,
    },
    workSpent: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
    },
    workButton: {
      flexDirection: "row",
    },
    sheet: {
      backgroundColor: colors.surface,
    },
    content: {
      padding: 20,
      paddingTop: 28,
    },
  })
);
