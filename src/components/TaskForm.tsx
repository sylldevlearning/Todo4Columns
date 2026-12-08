import Ionicons from "@expo/vector-icons/Ionicons";
import React, { ReactNode, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { DateSuggestion } from "../smartInput";
import { CATEGORY_BY_KEY, categoryFromFlags } from "../constants/categories";
import { offerToFinishAfterStep } from "../finishPrompt";
import { t, translated } from "../i18n";
import {
  DELEGATE_FOLLOW_UP_OPTIONS,
  DO_NAG_OPTIONS,
  EMPTY_REMINDER_FIELDS,
  hasReminder,
  PLAN_REMINDER_OPTIONS,
} from "../reminders";
import { Settings } from "../settings";
import { delegationMessage, shareMessage } from "../delegation";
import { isDueSoon } from "../notifications/status";
import { quietNoticeFor } from "../quietNotice";
import {
  isRoutine,
  proposedDue,
  RECURRENCE_FREQS,
  recurrenceLabel,
  withAnchors,
} from "../recurrence";
import { keepStoredChanges, stepsOf } from "../steps";
import { colors, fonts, TOUCH_SIZE, withAlpha, themedStyles } from "../theme";
import { Category, Recurrence, ReminderFields, Task, TaskStep } from "../types";
import DueDateField from "./DueDateField";
import InfoButton, { InfoKey } from "./InfoButton";
import OptionPills from "./OptionPills";
import StepsEditor from "./StepsEditor";
import TitleField from "./TitleField";
import ProgressBar from "./ProgressBar";
import { PROGRESS_VALUES, taskProgress } from "../progress";

export interface TaskFormValues extends ReminderFields {
  title: string;
  category: Category;
  steps: TaskStep[];
  progress: number | null; // avancement réglé à la main (sans étapes)
}

interface Props {
  task?: Task; // modification
  initialCategory?: Category; // création depuis un quadrant
  autoStartVoice?: boolean; // appui long sur « + » : la dictée démarre à l'ouverture
  settings: Settings;
  notificationsDenied?: boolean; // autorisation refusée : les rappels ne s'afficheront pas
  onOpenSettings?: () => void;
  onEditQuietHours?: () => void; // « Modifier la plage » : Réglages, section plage silencieuse
  onDisableQuietHours?: () => void; // « Désactiver la plage »
  onSubmit: (values: TaskFormValues) => void;
  // Dernière étape cochée et « Terminer » choisi : enregistre puis termine la tâche
  onComplete?: (values: TaskFormValues) => void;
}

// « Répéter » : Jamais, puis chaque règle (valeur = position dans RECURRENCE_FREQS)
const RECURRENCE_OPTIONS = [
  translated(() => t.recurrence.never, null as number | null),
  ...RECURRENCE_FREQS.map((freq, i) => translated(() => t.recurrence[freq], i as number | null)),
];
// Jours de la semaine, du lundi au dimanche (0 = dimanche)
const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 0];

// Création sans quadrant précisé : « Planifier » (important, pas urgent)
const DEFAULT_CATEGORY: Category = "INU";

function Field({ label, info, children }: { label: string; info?: InfoKey; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {info && <InfoButton info={info} />}
      </View>
      {children}
    </View>
  );
}

function SwitchRow({
  label,
  hint,
  info,
  value,
  onChange,
  color,
}: {
  label: string;
  hint?: string;
  info?: InfoKey;
  value: boolean;
  onChange: (value: boolean) => void;
  color: string;
}) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchText}>
        <Text style={styles.switchLabel}>{label}</Text>
        {hint && <Text style={styles.switchHint}>{hint}</Text>}
      </View>
      {info && <InfoButton info={info} />}
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: color }}
        thumbColor={colors.white}
      />
    </View>
  );
}

function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

// Formulaire de la fiche « Nouvelle tâche » / modification
export default function TaskForm({
  task,
  initialCategory,
  autoStartVoice = false,
  settings,
  notificationsDenied = false,
  onOpenSettings,
  onEditQuietHours,
  onDisableQuietHours,
  onSubmit,
  onComplete,
}: Props) {
  const start = CATEGORY_BY_KEY[task?.category ?? initialCategory ?? DEFAULT_CATEGORY];

  const [title, setTitle] = useState(task?.title ?? "");
  const [urgent, setUrgent] = useState(start.urgent);
  const [important, setImportant] = useState(start.important);
  // Options de chaque quadrant, gardées séparément pour pouvoir changer d'avis
  const [doNag, setDoNag] = useState<number | null>(
    task?.category === "UI" ? task.nagInterval : settings.doNagInterval
  );
  const [doRepeat, setDoRepeat] = useState(
    task?.category === "UI" ? task.nagRepeat : settings.nagRepeat
  );
  const [planDue, setPlanDue] = useState<number | null>(task?.dueAt ?? null);
  const [planReminder, setPlanReminder] = useState<number | null>(
    task?.category === "INU" && task.reminderOffset !== null
      ? task.reminderOffset
      : settings.planReminderOffset
  );
  const [recurrence, setRecurrence] = useState<Recurrence | null>(task?.recurrence ?? null);
  const [delegateTo, setDelegateTo] = useState(task?.delegatedTo ?? "");
  const [delegateFollowUp, setDelegateFollowUp] = useState<number | null>(
    task?.category === "UDI" && task.nagInterval !== null
      ? task.nagInterval
      : settings.delegateFollowUp
  );

  const [steps, setSteps] = useState<TaskStep[]>(task ? stepsOf(task) : []);
  const [progress, setProgress] = useState<number | null>(task?.progress ?? null);
  // Avancement enregistré ailleurs pendant que la fiche est ouverte (« J'arrête ici ») : repris
  // ici, pour qu'« Enregistrer » ne remette pas l'ancienne valeur
  const storedProgress = task?.progress ?? null;
  const lastStoredProgress = useRef(storedProgress);
  useEffect(() => {
    if (storedProgress === lastStoredProgress.current) return;
    lastStoredProgress.current = storedProgress;
    setProgress(storedProgress);
  }, [storedProgress]);
  // Étapes avec un titre : l'avancement est calculé d'après elles
  const namedSteps = steps.filter((s) => s.title.trim() !== "");
  // Étapes à l'ouverture : une coche ou un jour changés ailleurs entre-temps ne sont pas écrasés
  const initialSteps = useRef(steps);

  const category = CATEGORY_BY_KEY[categoryFromFlags(urgent, important)];
  const canSubmit = title.trim() !== "";

  // Une tâche récurrente a forcément une échéance : la retirer arrête la répétition
  const changeDue = (value: number | null) => {
    setPlanDue(value);
    if (value === null) setRecurrence(null);
  };

  // Suggestion « Échéance : … » appliquée : titre sans l'expression et échéance. « Si j'ai le
  // temps » n'a pas d'échéance : la tâche passe en « Planifier » pour la garder.
  const applyDate = (date: DateSuggestion) => {
    setTitle(date.title);
    setPlanDue(date.due);
    if (!urgent && !important) setImportant(true);
  };

  // Choix de la répétition ; sans échéance, la prochaine occurrence à 9 h est proposée
  const chooseRecurrence = (value: number | null) => {
    if (value === null) return setRecurrence(null);
    const freq = RECURRENCE_FREQS[value];
    const due = planDue ?? proposedDue({ freq }, Date.now());
    if (planDue === null) setPlanDue(due);
    setRecurrence(
      freq === "weekly"
        ? { freq, days: recurrence?.days?.length ? recurrence.days : [new Date(due).getDay()] }
        : { freq }
    );
  };

  // Au moins un jour reste choisi
  const toggleDay = (day: number) => {
    const days = recurrence?.days ?? [];
    if (days.includes(day) && days.length === 1) return;
    setRecurrence({
      freq: "weekly",
      days: days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
    });
  };

  // Règle enregistrée : jour du mois et mois repris de l'échéance, sauf s'ils n'ont pas changé
  // (un 31 ramené au 30 avril doit redevenir le 31 en mai)
  const savedRecurrence = (): Recurrence | null => {
    if (!recurrence || planDue === null) return null;
    const unchanged =
      task?.recurrence?.freq === recurrence.freq && task.dueAt === planDue;
    return withAnchors(
      unchanged ? { ...task!.recurrence!, days: recurrence.days } : { freq: recurrence.freq, days: recurrence.days },
      planDue
    );
  };

  const reminderFields = (): ReminderFields => {
    switch (category.key) {
      case "UI":
        return {
          ...EMPTY_REMINDER_FIELDS,
          nagInterval: doNag,
          nagRepeat: doNag !== null && doRepeat,
          dueAt: planDue,
          // Tâche récurrente passée en Faire : répétition et rappel gardés
          ...(savedRecurrence()
            ? { dueAt: planDue, recurrence: savedRecurrence(), reminderOffset: planReminder }
            : {}),
        };
      case "INU":
        return {
          ...EMPTY_REMINDER_FIELDS,
          dueAt: planDue,
          reminderOffset: planReminder,
          recurrence: savedRecurrence(),
        };
      case "UDI":
        return {
          ...EMPTY_REMINDER_FIELDS,
          delegatedTo: delegateTo.trim() || null,
          nagInterval: delegateFollowUp,
          dueAt: planDue,
        };
      case "NDNI":
        return { ...EMPTY_REMINDER_FIELDS };
    }
  };

  const values = (nextSteps: TaskStep[] = steps): TaskFormValues => ({
    title: title.trim(),
    category: category.key,
    ...reminderFields(),
    progress,
    // Étape sans titre : retirée
    steps: keepStoredChanges(
      nextSteps.filter((s) => s.title.trim() !== "").map((s) => ({ ...s, title: s.title.trim() })),
      initialSteps.current,
      task ? stepsOf(task) : []
    ),
  });

  const submit = () => {
    if (!canSubmit) return;
    onSubmit(values());
  };

  // Étape cochée (retour visible sur sa ligne) : la dernière d'une tâche existante propose de la terminer
  const stepToggled = (step: TaskStep, next: TaskStep[]) => {
    if (!step.done) return;
    if (task && !task.isDone && onComplete && canSubmit) {
      offerToFinishAfterStep(next, step.id, () => onComplete(values(next)));
    }
  };

  const pillColors = { color: category.color, onColor: category.onColor };
  const quietNotice = quietNoticeFor(
    { category: category.key, ...reminderFields() },
    settings,
    Date.now()
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading} accessibilityRole="header">
        {task ? t.form.editTitle : t.form.newTitle}
      </Text>

      <TitleField
        value={title}
        onChangeText={setTitle}
        onSubmitEditing={submit}
        autoFocus={!task}
        autoStartVoice={autoStartVoice}
        urgent={urgent}
        important={important}
        accent={category.textColor}
        onApplyDate={applyDate}
        onTurnOnUrgent={() => setUrgent(true)}
        onTurnOnImportant={() => setImportant(true)}
      />

      <View style={styles.card}>
        <SwitchRow
          label={t.form.urgentQuestion}
          hint={t.form.urgentHint}
          info="urgent"
          value={urgent}
          onChange={setUrgent}
          color={category.color}
        />
        <View style={styles.separator} />
        <SwitchRow
          label={t.form.importantQuestion}
          hint={t.form.importantHint}
          info="important"
          value={important}
          onChange={setImportant}
          color={category.color}
        />
      </View>

      <View
        style={[
          styles.quadrant,
          {
            backgroundColor: withAlpha(category.color, 0.12),
            borderColor: withAlpha(category.color, 0.35),
          },
        ]}
        accessibilityLiveRegion="polite"
      >
        <Text style={[styles.quadrantName, { color: category.textColor }]}>
          → {category.name}
        </Text>
        <Text style={styles.quadrantDescription}>{category.description}</Text>
      </View>

      {category.key === "UI" && (
        <>
          <Field label={t.form.doNag} info="nag">
            <OptionPills options={DO_NAG_OPTIONS} value={doNag} onChange={setDoNag} {...pillColors} />
          </Field>
          {doNag !== null && (
            <View style={styles.card}>
              <SwitchRow
                label={t.form.repeat(settings.maxNags)}
                info="repeat"
                value={doRepeat}
                onChange={setDoRepeat}
                color={category.color}
              />
            </View>
          )}
          {recurrence && planDue !== null && (
            <View style={styles.repeats}>
              <Text style={styles.note}>{t.recurrence.repeats(recurrenceLabel(recurrence))}</Text>
              <LinkButton label={t.recurrence.stop} onPress={() => setRecurrence(null)} />
            </View>
          )}
        </>
      )}

      {category.key === "INU" && (
        <>
          <Field label={t.form.due}>
            <DueDateField value={planDue} onChange={changeDue} color={category.textColor} />
          </Field>
          {/* Échéance proche et « C'est urgent ? » sur Non : simple suggestion, rien n'est bloqué */}
          {planDue !== null && isDueSoon(planDue, Date.now()) && !isRoutine(recurrence) && (
            <View style={styles.suggestion} accessibilityLiveRegion="polite">
              <Text style={styles.suggestionText}>{t.escalation.suggestion}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setUrgent(true)}
                style={styles.suggestionAction}
              >
                <Text style={[styles.suggestionActionText, { color: CATEGORY_BY_KEY.UI.textColor }]}>
                  {t.escalation.suggestionAction}
                </Text>
              </Pressable>
            </View>
          )}
          <Field label={t.form.remindMe} info="reminder">
            <OptionPills
              options={PLAN_REMINDER_OPTIONS}
              value={planReminder}
              onChange={setPlanReminder}
              {...pillColors}
            />
          </Field>
          <Field label={t.recurrence.label} info="recurrence">
            <OptionPills
              options={RECURRENCE_OPTIONS}
              value={recurrence ? RECURRENCE_FREQS.indexOf(recurrence.freq) : null}
              onChange={chooseRecurrence}
              {...pillColors}
            />
          </Field>
          {recurrence?.freq === "weekly" && (
            <View style={styles.days} accessibilityLabel={t.recurrence.days}>
              {WEEK_DAYS.map((day) => {
                const checked = recurrence.days?.includes(day) ?? false;
                return (
                  <Pressable
                    key={day}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}
                    onPress={() => toggleDay(day)}
                    style={[styles.day, checked && { backgroundColor: category.color, borderColor: category.color }]}
                  >
                    <Text style={[styles.dayText, checked && { color: category.onColor }]}>
                      {t.settings.weekdays[day]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {task?.recurrence && recurrence && (
            <LinkButton label={t.recurrence.stop} onPress={() => setRecurrence(null)} />
          )}
        </>
      )}

      {category.key === "UDI" && (
        <>
          <Field label={t.form.delegatedTo} info="delegatedTo">
            <TextInput
              style={styles.input}
              placeholder={t.form.personPlaceholder}
              placeholderTextColor={colors.textMuted}
              value={delegateTo}
              onChangeText={setDelegateTo}
              accessibilityLabel={t.form.delegatedTo}
            />
          </Field>
          <Field label={t.form.followUp} info="followUp">
            <OptionPills
              options={DELEGATE_FOLLOW_UP_OPTIONS}
              value={delegateFollowUp}
              onChange={setDelegateFollowUp}
              {...pillColors}
            />
          </Field>
          <Field label={t.form.dueOptional}>
            <DueDateField value={planDue} onChange={changeDue} color={category.textColor} />
          </Field>
          {/* Message prêt, envoyé avec l'appli et à la personne choisies dans le partage */}
          {title.trim() !== "" && (
            <View style={styles.sendRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.delegation.send(delegateTo.trim() || null)}
                onPress={() =>
                  shareMessage(
                    delegationMessage({
                      title: title.trim(),
                      delegatedTo: delegateTo.trim() || null,
                      dueAt: planDue,
                    })
                  )
                }
                style={({ pressed }) => [
                  styles.send,
                  { borderColor: withAlpha(category.color, 0.5), backgroundColor: withAlpha(category.color, 0.12) },
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="paper-plane-outline" size={18} color={category.textColor} />
                <Text style={[styles.sendText, { color: category.textColor }]}>
                  {t.delegation.send(delegateTo.trim() || null)}
                </Text>
              </Pressable>
              <InfoButton info="delegateSend" />
            </View>
          )}
        </>
      )}

      <Field label={t.steps.section} info="steps">
        <StepsEditor
          steps={steps}
          onChange={setSteps}
          onToggled={stepToggled}
          color={category.color}
          onColor={category.onColor}
          textColor={category.textColor}
        />
      </Field>

      <Field label={t.progress.label} info="progress">
        {namedSteps.length > 0 ? (
          <View style={styles.progress}>
            <View style={styles.progressRow}>
              <Text style={styles.note}>{t.progress.auto}</Text>
              <Text style={[styles.progressValue, { color: category.textColor }]}>
                {t.progress.value(taskProgress({ steps: namedSteps, progress }) ?? 0)}
              </Text>
            </View>
            <ProgressBar percent={taskProgress({ steps: namedSteps, progress }) ?? 0} color={category.color} height={6} />
          </View>
        ) : (
          <OptionPills
            options={PROGRESS_VALUES.map((value) => ({ label: t.progress.value(value), value }))}
            value={progress ?? 0}
            onChange={(value) => setProgress(value ?? 0)}
            {...pillColors}
          />
        )}
      </Field>

      {/* Rappel dans la plage silencieuse : simple information, rien n'est bloqué */}
      {quietNotice && (
        <View style={styles.quiet} accessibilityLiveRegion="polite">
          <View style={styles.quietRow}>
            <Ionicons name="moon-outline" size={16} color={colors.textMuted} />
            <Text style={styles.quietText}>
              {t.quietNotice.message(quietNotice.start, quietNotice.end, quietNotice.arrival)}
            </Text>
          </View>
          <View style={styles.quietActions}>
            {onEditQuietHours && <LinkButton label={t.quietNotice.edit} onPress={onEditQuietHours} />}
            {onDisableQuietHours && (
              <LinkButton label={t.quietNotice.disable} onPress={onDisableQuietHours} />
            )}
          </View>
        </View>
      )}

      {category.key === "NDNI" && (
        <Text style={styles.note}>
          {settings.autoArchive ? t.form.ndniNoteArchive : t.form.ndniNote}
        </Text>
      )}

      {notificationsDenied && hasReminder(category.key, reminderFields(), steps) && (
        <View style={styles.denied}>
          <Text style={styles.deniedText}>{t.form.notificationsDenied}</Text>
          <Pressable accessibilityRole="link" onPress={onOpenSettings} style={styles.deniedLink}>
            <Text style={styles.deniedLinkText}>{t.common.openPhoneSettings}</Text>
          </Pressable>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !canSubmit }}
        disabled={!canSubmit}
        onPress={submit}
        style={({ pressed }) => [
          styles.submit,
          { backgroundColor: category.color },
          !canSubmit && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.submitText, { color: category.onColor }]}>
          {task ? t.form.save : t.form.addTo(category.name)}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    progress: {
      gap: 8,
    },
    progressRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    progressValue: {
      fontFamily: fonts.extrabold,
      fontSize: 16,
    },
    container: {
      gap: 16,
    },
    heading: {
      fontFamily: fonts.extrabold,
      fontSize: 22,
      color: colors.text,
    },
    card: {
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      paddingHorizontal: 16,
    },
    separator: {
      height: 1,
      backgroundColor: colors.border,
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 60,
      gap: 12,
    },
    switchText: {
      flex: 1,
      paddingVertical: 10,
    },
    switchLabel: {
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.text,
    },
    switchHint: {
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.textMuted,
      marginTop: 2,
    },
    quadrant: {
      borderRadius: 16,
      borderWidth: 1,
      padding: 14,
    },
    quadrantName: {
      fontFamily: fonts.extrabold,
      fontSize: 18,
    },
    quadrantDescription: {
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.text,
      marginTop: 4,
    },
    field: {
      gap: 8,
    },
    labelRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
    },
    fieldLabel: {
      fontFamily: fonts.bold,
      fontSize: 13,
      letterSpacing: 0.4,
      textTransform: "uppercase",
      color: colors.textMuted,
    },
    input: {
      minHeight: TOUCH_SIZE + 4,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.text,
    },
    sendRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    send: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: TOUCH_SIZE + 4,
      borderRadius: 14,
      borderWidth: 1,
    },
    sendText: {
      fontFamily: fonts.bold,
      fontSize: 15,
    },
    quiet: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingTop: 10,
    },
    quietRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
    },
    quietText: {
      flex: 1,
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    quietActions: {
      flexDirection: "row",
      flexWrap: "wrap",
      columnGap: 20,
    },
    days: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginTop: -6,
    },
    day: {
      minWidth: TOUCH_SIZE,
      minHeight: TOUCH_SIZE,
      paddingHorizontal: 8,
      borderRadius: TOUCH_SIZE / 2,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    dayText: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.text,
    },
    repeats: {
      gap: 0,
    },
    link: {
      minHeight: TOUCH_SIZE,
      justifyContent: "center",
      alignSelf: "flex-start",
    },
    linkText: {
      fontFamily: fonts.bold,
      fontSize: 14,
      color: colors.text,
      textDecorationLine: "underline",
    },
    suggestion: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      columnGap: 8,
      marginTop: -8,
    },
    suggestionText: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
    },
    suggestionAction: {
      minHeight: TOUCH_SIZE,
      justifyContent: "center",
    },
    suggestionActionText: {
      fontFamily: fonts.bold,
      fontSize: 13,
      textDecorationLine: "underline",
    },
    note: {
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.textMuted,
    },
    denied: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingTop: 10,
    },
    deniedText: {
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.textMuted,
    },
    deniedLink: {
      minHeight: TOUCH_SIZE,
      justifyContent: "center",
    },
    deniedLinkText: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.text,
      textDecorationLine: "underline",
    },
    submit: {
      minHeight: 54,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
    },
    submitText: {
      fontFamily: fonts.extrabold,
      fontSize: 16,
    },
    disabled: {
      opacity: 0.45,
    },
    pressed: {
      opacity: 0.85,
    },
  })
);
