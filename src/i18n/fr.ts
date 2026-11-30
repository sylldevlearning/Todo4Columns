import { Category } from "../types";

// Textes en français (langue de référence : en.ts doit avoir exactement les mêmes clés)
const s = (n: number) => (n > 1 ? "s" : "");

export const fr = {
  locale: "fr-FR", // dates et heures

  common: {
    cancel: "Annuler",
    ok: "OK",
    back: "Retour",
    delete: "Supprimer",
    settings: "Réglages",
    openPhoneSettings: "Ouvrir les réglages du téléphone",
  },

  // Quadrants : seules les clés UI / INU / UDI / NDNI sont enregistrées
  categories: {
    UI: {
      name: "Faire",
      subtitle: "Maintenant",
      axisLabel: "Urgent et important",
      description: "Urgent et important : à faire toi-même, maintenant.",
    },
    INU: {
      name: "Planifier",
      subtitle: "Bloquer un créneau",
      axisLabel: "Important, pas urgent",
      description: "Important mais pas urgent : bloque un créneau pour t'y mettre.",
    },
    UDI: {
      name: "Déléguer",
      subtitle: "Confier et relancer",
      axisLabel: "Urgent, pas important",
      description: "Urgent mais pas important : confie-la et relance la personne.",
    },
    NDNI: {
      name: "Si j'ai le temps",
      subtitle: "Plus tard, peut-être",
      axisLabel: "Ni urgent ni important",
      description: "Ni urgent ni important : à faire seulement s'il te reste du temps.",
    },
  } as Record<Category, { name: string; subtitle: string; axisLabel: string; description: string }>,

  matrix: {
    title: "Ma matrice",
    taskCount: (n: number) => `${n} tâche${s(n)}`,
    newTask: "Nouvelle tâche",
    urgent: "Urgent",
    notUrgent: "Pas urgent",
    important: "Important",
    notImportant: "Pas important",
    cellLabel: (name: string, n: number) => `${name}, ${n} tâche${s(n)} à faire`,
    others: (n: number) => `+${n} autre${s(n)}`,
    empty: "Aucune tâche",
  },

  quadrant: {
    subtitle: (axis: string, n: number) => `${axis} · ${n} à faire`,
    empty: "Rien à faire ici pour l'instant.",
    done: (n: number) => `Terminées · ${n}`,
    clearDone: "Vider les terminées",
    newTaskIn: (name: string) => `Nouvelle tâche dans « ${name} »`,
  },

  // Bandeau « Annuler »
  undo: {
    action: "Annuler",
    reopened: "Tâche rouverte",
    completed: "Tâche terminée",
    stepDone: "Étape cochée",
    deleted: (n: number) => (n > 1 ? `${n} tâches supprimées` : "Tâche supprimée"),
    snoozed: "Relance reportée d'1 h",
    movedToDo: "Passée en Faire",
    movedTo: (name: string) => `Déplacée vers « ${name} »`,
  },

  card: {
    markTodo: (title: string) => `Marquer « ${title} » comme à faire`,
    markDone: (title: string) => `Marquer « ${title} » comme terminée`,
    reopen: "Rouvrir",
    complete: "Terminer",
    edit: (title: string) => `Modifier « ${title} »`,
    options: (title: string) => `Options de « ${title} »`,
    snooze: "Reporter 1 h",
    move: "Déplacer…",
    moveToDo: "Passer en Faire",
  },

  chips: {
    waitingSince: (duration: string) => `En attente depuis ${duration}`,
    nextIn: (duration: string) => `Relance dans ${duration}`,
    nagCount: (index: number, total: number) => `Relance ${index}/${total}`,
    soonUrgent: "Bientôt urgente",
    late: "En retard",
  },

  // Tâches récurrentes
  recurrence: {
    label: "Répéter",
    never: "Jamais",
    daily: "Chaque jour",
    weekdays: "Jours de semaine",
    weekly: "Chaque semaine",
    monthly: "Chaque mois",
    yearly: "Chaque année",
    days: "Jours",
    weeklyOn: (days: string) => `Chaque semaine · ${days}`,
    repeats: (rule: string) => `Se répète : ${rule.toLowerCase()}`,
    stop: "Arrêter de répéter",
  },

  // Escalade : tâches « Planifier » dont l'échéance arrive dans moins de 48 h
  escalation: {
    banner: (n: number) => (n > 1 ? `${n} tâches deviennent urgentes` : "1 tâche devient urgente"),
    listTitle: "Bientôt urgentes",
    listBody: "Leur échéance arrive dans moins de 48 h. Passe-les en « Faire » pour t'en occuper maintenant.",
    suggestion: "Échéance dans moins de 48 h : c'est sans doute urgent.",
    suggestionAction: "Marquer comme urgent",
    escalated: (n: number) =>
      n > 1 ? `${n} tâches planifiées sont passées en Faire` : "1 tâche planifiée est passée en Faire",
  },

  menu: {
    close: "Fermer le menu",
    moveTo: "Déplacer vers…",
    moveToLabel: (name: string) => `Déplacer vers « ${name} »`,
    timer: "Minuteur",
  },

  timer: {
    title: "Minuteur",
    subtitle: "Durée en minutes",
    placeholder: "Ex. : 25",
    inputLabel: "Durée du minuteur en minutes",
    invalidTitle: "Durée invalide",
    invalidBody: "Veuillez entrer un nombre de minutes valide.",
    start: "Démarrer",
    expiredTitle: "Temps écoulé",
    expiredOne: (title: string) => `Le délai pour la tâche « ${title} » est terminé !`,
    expiredMany: (titles: string[]) =>
      `Le délai est terminé pour les tâches : ${titles.map((x) => `« ${x} »`).join(", ")}`,
  },

  form: {
    newTitle: "Nouvelle tâche",
    editTitle: "Modifier la tâche",
    titlePlaceholder: "Titre de la tâche",
    titleLabel: "Titre",
    urgentQuestion: "C'est urgent ?",
    urgentHint: "À traiter dans les 48 h",
    importantQuestion: "C'est important ?",
    importantHint: "Ça compte pour tes objectifs",
    doNag: "Relancer si pas faite après",
    repeat: (max: number) => `Répéter jusqu'à ce que ce soit fait (${max} max)`,
    due: "Échéance",
    remindMe: "Me rappeler",
    delegatedTo: "Confié à",
    dueOptional: "Échéance (facultative)",
    personPlaceholder: "Nom de la personne",
    followUp: "Relancer la personne",
    ndniNote: "Pas de rappel.",
    ndniNoteArchive: "Pas de rappel. La tâche sera archivée automatiquement dans 7 jours.",
    notificationsDenied: "Les notifications sont désactivées : ce rappel ne s'affichera pas.",
    save: "Enregistrer",
    addTo: (name: string) => `Ajouter à « ${name} »`,
  },

  dueDate: {
    add: "Ajouter une échéance",
    label: (date: string) => `Échéance : ${date}`,
    remove: "Retirer l'échéance",
  },

  // Options de rappel et durées
  reminders: {
    min: (n: number) => `${n} min`,
    hours: (n: number) => `${n} h`,
    hoursMinutes: (h: number, m: string) => `${h} h ${m}`,
    days: (n: number) => `${n} j`,
    oneDay: "1 jour",
    never: "Jamais",
    onTheDay: "Le jour J",
    oneHourBefore: "1 h avant",
    dayBefore: "La veille",
    oneMinuteBefore: "1 min avant",
    tomorrow: "Demain",
    inThreeDays: "Dans 3 jours",
    oneWeek: "1 semaine",
    nagLabel: (option: string, repeated: boolean) =>
      `Relance ${option}${repeated ? " · répétée" : ""}`,
    followUpLabel: (option: string) => `Relance ${option.toLowerCase()}`,
  },

  settings: {
    title: "Réglages",
    defaults: "Rappels par défaut",
    doField: "Faire · relancer si pas faite après",
    repeatUntilDone: "Répéter jusqu'à ce que ce soit fait",
    maxNags: "Nombre maximum de relances",
    planField: "Planifier · me rappeler",
    delegateField: "Déléguer · relancer la personne",
    quietHours: "Plage silencieuse",
    quietHoursHint: "Les rappels prévus pendant cette plage sont décalés à sa fin.",
    quietHoursToggle: "Activer la plage silencieuse",
    start: "Début",
    end: "Fin",
    notifications: "Notifications",
    permission: {
      granted: "Autorisées",
      denied: "Refusées : aucun rappel ne s'affichera",
      undetermined: "Pas encore demandées",
    },
    allowNotifications: "Autoriser les notifications",
    notificationsOn: "Notifications : activées",
    notificationsOff: "Notifications : désactivées",
    animations: "Animations",
    celebrations: "Animations de célébration",
    celebrationsHint: "Des confettis et un petit mot quand tu termines une tâche.",
    archives: (n: number) => `Archives · ${n}`,
    autoArchive: "Archiver automatiquement les tâches « Si j'ai le temps » après 7 jours",
    archivesHint: "Les tâches archivées apparaissent ici.",
    archivedOn: (date: string) => `Archivée ${date}`,
    restore: "Restaurer",
    deleteForever: "Supprimer définitivement",
    deleteForeverBody: (title: string) => `« ${title} » sera supprimée sans retour possible.`,
    androidDelay: "Sur Android, un rappel peut arriver avec quelques minutes de décalage.",
    help: "Aide",
    review: "Revue de la semaine",
    autoEscalate: "Basculer les tâches en retard dans Faire",
    weeklyReminder: "Me rappeler chaque semaine",
    reviewDay: "Jour",
    reviewTime: "Heure",
    weekdays: ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"],
    language: "Langue",
    appearance: "Apparence",
    appearanceAuto: "Automatique",
    appearanceLight: "Clair",
    appearanceDark: "Sombre",
    confirmDone: "Terminer une tâche",
    confirmDoneHint: "Le glissement vers la droite termine toujours directement.",
    confirmDouble: "Double appui",
    confirmDialog: "Fenêtre de confirmation",
    confirmSingle: "Appui simple",
    languageAuto: "Automatique (langue du téléphone)",
  },

  // Aide : cartes des boutons « i »
  help: {
    infoLabel: (title: string) => `En savoir plus : ${title}`,
    close: "Fermer",
    example: (text: string) => `Exemple : ${text}`,
    info: {
      UI: {
        title: "Faire",
        body: "Urgent et important : si ça attend, il y aura une vraie conséquence. Fais-le toi-même, aujourd'hui.",
        example: "envoyer le dossier qui doit partir ce soir.",
      },
      INU: {
        title: "Planifier",
        body: "Important mais pas urgent : c'est ce qui te fait avancer. Choisis un moment pour t'y mettre avant que ça devienne urgent.",
        example: "réviser un examen qui a lieu dans trois semaines.",
      },
      UDI: {
        title: "Déléguer",
        body: "Urgent mais pas important pour toi : quelqu'un d'autre peut s'en charger. Confie-le, puis relance la personne si tu n'as pas de nouvelles.",
        example: "demander à un collègue d'envoyer le compte rendu de la réunion.",
      },
      NDNI: {
        title: "Si j'ai le temps",
        body: "Ni urgent ni important : à faire seulement s'il te reste du temps. Pas de pression : garde-le pour un moment libre.",
        example: "trier les vieilles photos de ton téléphone.",
      },
      urgent: {
        title: "C'est urgent ?",
        body: "Est-ce que ça doit être fait aujourd'hui ou demain ? Si oui, c'est urgent. Sinon, ça peut attendre un moment choisi, même si c'est important.",
        example: "une facture à payer avant demain est urgente ; renouveler un passeport qui expire dans six mois ne l'est pas encore.",
      },
      important: {
        title: "C'est important ?",
        body: "Est-ce que ça compte pour tes objectifs, ta santé, ton travail ou tes proches ? Si ne jamais le faire aurait de vraies conséquences, c'est important.",
        example: "préparer un entretien d'embauche est important ; regarder la dernière vidéo à la mode ne l'est pas.",
      },
      nag: {
        title: "Relance",
        body: "Si la tâche n'est pas cochée après ce délai, tu reçois une notification. Touche « Fait » ou « Reporter 1 h » dans la notification : l'app s'ouvre et applique ton choix.",
        example: "avec « 2 h », une tâche créée à 9 h te relance à 11 h si elle n'est pas faite.",
      },
      repeat: {
        title: "Répéter la relance",
        body: "La relance revient au même intervalle tant que la tâche n'est pas cochée, jusqu'au nombre maximum de relances. Ensuite, elle s'arrête.",
        example: "relance toutes les 2 h, 3 au maximum : à 11 h, 13 h et 15 h.",
      },
      reminder: {
        title: "Me rappeler",
        body: "Pour une tâche avec une échéance : tu reçois un rappel avant, puis une notification à l'heure de l'échéance. « Le jour J » ne garde que la notification de l'échéance.",
        example: "échéance vendredi à 14 h avec « La veille » : rappel jeudi à 14 h, puis vendredi à 14 h.",
      },
      delegatedTo: {
        title: "Confié à",
        body: "Le nom de la personne à qui tu as confié la tâche. Il apparaît dans la relance pour que tu saches qui contacter. Ce champ est facultatif.",
        example: "avec « Marie », la relance demande « As-tu des nouvelles de Marie ? ».",
      },
      followUp: {
        title: "Relancer la personne",
        body: "Après ce délai, tu reçois une notification pour prendre des nouvelles. Si c'est réglé, réponds « Fait ».",
        example: "avec « Dans 3 jours », une tâche confiée lundi te relance jeudi.",
      },
      quietHours: {
        title: "Plage silencieuse",
        body: "Désactivée par défaut. Une fois activée, aucun rappel pendant cette plage : ceux qui tomberaient dedans arrivent à sa fin (les minuteurs sonnent quand même). Le mode « Ne pas déranger » du téléphone peut aussi bloquer les rappels : il se règle dans les paramètres du téléphone.",
        example: "de 22:00 à 08:00, une relance prévue à 23 h arrive à 8 h le lendemain.",
      },
      autoArchive: {
        title: "Archivage automatique",
        body: "Une tâche restée 7 jours dans « Si j'ai le temps » sans être faite part dans les archives. Ta matrice reste légère, et tu peux la restaurer ici à tout moment.",
        example: "une idée ajoutée lundi et pas faite est archivée le lundi suivant.",
      },
      balance: {
        title: "Ton équilibre",
        body: "La barre montre dans quelles cases étaient les tâches que tu as terminées. Anticiper, c'est faire les tâches « Planifier » avant qu'elles deviennent urgentes : plus cette part grandit, moins tu as d'urgences.",
        example: "« 6 tâches sur 10 anticipées » : 6 des 10 tâches terminées venaient de « Planifier ».",
      },
      review: {
        title: "Revue de la semaine",
        body: "Une fois par semaine, 5 minutes pour faire le tri : « Si j'ai le temps », tes priorités et les tâches confiées. C'est le meilleur moyen de garder ta matrice à jour et d'anticiper.",
        example: "le dimanche soir, archive deux vieilles idées, choisis 3 priorités et note que ton collègue a rendu son travail.",
      },
      reviewReminder: {
        title: "Rappel de la revue",
        body: "Une notification t'invite à faire ta revue chaque semaine, au jour et à l'heure choisis. Si l'heure tombe dans la plage silencieuse, le rappel arrive à sa fin.",
        example: "le dimanche à 18 h, pour préparer tranquillement la semaine qui vient.",
      },
      recurrence: {
        title: "Répéter",
        body: "Quand tu termines une tâche qui se répète, la suivante est créée toute seule, avec la prochaine échéance. Les occurrences manquées ne sont pas rattrapées : la suivante tombe toujours après aujourd'hui.",
        example: "« Payer le loyer » chaque mois le 31 : en avril, l'échéance passe au 30, le dernier jour du mois.",
      },
      delegateSend: {
        title: "Envoyer la tâche",
        body: "Ouvre le partage de ton téléphone avec un message prêt à envoyer. Tu choisis l'appli (SMS, WhatsApp, mail…) et la personne : l'app n'a pas accès à tes contacts.",
        example: "Salut Marie, peux-tu t'occuper de « Compte rendu » ? Merci !",
      },
      steps: {
        title: "Étapes",
        body: "Découpe une grosse tâche en petites étapes à cocher, dans l'ordre que tu veux (appui long sur une étape puis glisser). Donne un jour à une étape pour recevoir un rappel ce jour-là, à 9:00 ou à l'heure choisie, avec « Fait » et « Reporter à demain ». La tâche n'est terminée que quand tu la coches.",
        example: "« Préparer l'exposé » : chercher les sources, faire le plan, rédiger l'intro, répéter.",
      },
      progress: {
        title: "Avancement",
        body: "Avec des étapes, l'avancement suit les étapes cochées. Sans étapes, règle-le toi-même de 0 à 100 %. Il s'affiche en barre fine sur la carte.",
        example: "garde le doigt sur une tâche, puis touche « 50 % » : la carte montre une barre à moitié pleine.",
      },
      splitSessions: {
        title: "Répartir sur plusieurs jours",
        body: "Crée d'un coup plusieurs séances de travail, chacune avec son rappel : des jours d'affilée, certains jours de la semaine (lun, mer, ven…) ou des dates précises choisies sur un mini-calendrier. Un aperçu s'affiche avant de valider.",
        example: "lundi, mercredi et vendredi, 1 h : 3 séances cette semaine, à prolonger avec + si tu veux.",
      },
      backup: {
        title: "Sauvegarde",
        body: "« Exporter » crée un fichier non chiffré avec toutes tes données : garde-le en lieu sûr (Drive, mail, fichiers). « Importer » remplace les données de ce téléphone par celles d'un fichier, après une copie de secours. Sur Android, la sauvegarde automatique de Google garde aussi tes données, si elle est activée sur le téléphone.",
        example: "avant de changer de téléphone, exporte tes données dans Drive, puis importe le fichier sur le nouveau.",
      },
      drive: {
        title: "Synchronisation Google Drive",
        body: "Facultative : tes tâches (étapes et avancement compris), le journal des tâches terminées et tes revues sont synchronisés entre les téléphones connectés au même compte, via un dossier caché de ton Google Drive réservé à DoFirst : il n'apparaît pas dans tes fichiers et personne d'autre n'y a accès, pas même le développeur. Les réglages restent propres à chaque téléphone ; une tâche modifiée sur deux téléphones garde sa version la plus récente (d'après l'heure des téléphones) ; une tâche supprimée l'est partout. Une copie par jour est gardée 5 jours.",
        example: "coche une tâche sur ton téléphone : elle est cochée sur ta tablette dès sa prochaine synchronisation. Hors ligne, rien n'est perdu : tout part au retour du réseau.",
      },
      calendar: {
        title: "Calendrier",
        body: "Chaque jour montre des points aux couleurs des quadrants et le nombre de tâches : échéances, étapes prévues et prochaines occurrences des tâches récurrentes (en pointillés, « Prévue »). Touche un jour pour voir sa frise horaire, puis une tâche pour ouvrir sa fiche.",
        example: "glisse vers la gauche pour passer au mois suivant ; « Aujourd'hui » te ramène au jour même.",
      },
      voice: {
        title: "Dictée",
        body: "Touche le micro pour dicter le titre : le texte s'affiche pendant que tu parles et l'écoute s'arrête après un silence. La reconnaissance vocale du téléphone fait le travail, sur l'appareil quand il le permet ; rien n'est enregistré. DoFirst repère aussi une date (« demain à 15 h ») ou les mots « urgent » et « important », et te propose de les appliquer.",
        example: "dis « Appeler le garage vendredi » puis touche « Appliquer » : l'échéance est réglée sur vendredi 9 h.",
      },
      autoEscalate: {
        title: "Tâches en retard",
        body: "Quand l'échéance d'une tâche « Planifier » est dépassée, elle passe toute seule dans « Faire », avec ses relances. Un message te prévient, et « Annuler » la remet dans « Planifier ».",
        example: "« Préparer la réunion », prévue pour 14 h et pas faite, passe en « Faire » à 14 h avec la puce « En retard ».",
      },
      soonUrgent: {
        title: "Bientôt urgente",
        body: "L'échéance de cette tâche « Planifier » arrive dans moins de 48 h : elle est en train de devenir urgente. « Passer en Faire » la range avec ce qui se traite maintenant.",
        example: "un dossier prévu de longue date, à rendre demain à 17 h, passe en « Faire » ce matin.",
      },
      celebrations: {
        title: "Animations de célébration",
        body: "Quand tu termines une tâche, des confettis et un petit mot s'affichent. Désactive-les si tu préfères une app plus sobre.",
        example: "glisse une tâche vers la droite pour la terminer et voir l'animation.",
      },
      language: {
        title: "Langue",
        body: "« Automatique » suit la langue du téléphone, ou l'anglais si DoFirst n'est pas traduite dans cette langue. Choisis une langue pour l'imposer : tout change tout de suite, notifications comprises. Les titres de tes tâches ne sont pas traduits.",
        example: "un téléphone en suédois affiche l'app en anglais ; choisis « Français » pour la garder en français.",
      },
      work: {
        title: "Commencer une tâche",
        body: "« Commencer » met la tâche en cours : un badge l'indique sur sa carte et dans la matrice, et le temps passé se compte, même app fermée. Une seule tâche est en cours à la fois. « J'arrête ici » te demande où tu en es, en ce que tu as fait ou en ce qu'il te reste, par pas de 10 %, ou te laisse la terminer.",
        example: "commence « Rédiger le rapport », puis arrête-toi avec « Il me reste 30 % » : la carte affiche 70 % et la fiche le temps passé.",
      },
      confirmDone: {
        title: "Terminer une tâche",
        body: "Pour ne pas terminer une tâche par accident : avec « Double appui » (par défaut), touche le cercle, il se remplit, puis touche-le encore dans les 3 secondes. « Fenêtre de confirmation » te demande « Oui » ou « Non », « Appui simple » termine tout de suite. Glisser vers la droite termine toujours directement.",
        example: "une tâche terminée par erreur se rouvre depuis « Terminées », en bas de sa case.",
      },
      appearance: {
        title: "Apparence",
        body: "« Automatique » suit le thème du téléphone et change avec lui ; « Clair » ou « Sombre » gardent toujours le même. Le changement est immédiat, widgets compris, et ce réglage reste propre à ce téléphone.",
        example: "choisis « Automatique » pour passer en sombre le soir si ton téléphone le fait.",
      },
    },
  },

  // Présentation au premier lancement (3 écrans)
  onboarding: {
    skip: "Passer",
    next: "Suivant",
    start: "C'est parti",
    progress: (page: number, total: number) => `Écran ${page} sur ${total}`,
    replay: "Revoir la présentation",
    matrix: {
      title: "Urgent ou important ?",
      body: "La matrice d'Eisenhower range chaque tâche selon deux questions. Ça donne 4 cases, et chacune te dit quoi faire.",
    },
    create: {
      title: "Deux questions, c'est tout",
      body: "Quand tu crées une tâche, réponds à « C'est urgent ? » et « C'est important ? ». L'app la range toute seule dans la bonne case.",
    },
    gestures: {
      title: "Gestes et étapes",
      body: "Glisse une tâche vers la droite pour la terminer, vers la gauche pour la supprimer. Garde le doigt dessus pour cocher ses étapes ou régler son avancement.",
    },
    // Textes des illustrations
    reminders: {
      title: "Ne rate plus rien",
      body: "DoFirst te rappelle tes tâches au bon moment, relance ce qui n'est pas fait et te prévient quand une tâche devient urgente.",
    },
    calendar: {
      title: "Calendrier et dictée",
      body: "Le calendrier montre tes tâches jour par jour. Touche le micro pour dicter une tâche : « demain à 15 h » devient une échéance en un appui. Ajoute aussi un widget DoFirst sur ton écran d'accueil.",
    },
    drive: {
      title: "Synchronisation Google Drive",
      body: "Facultatif : connecte ton compte Google pour synchroniser tes tâches entre tes téléphones, dans un dossier privé de ton Drive. Tu peux le faire plus tard dans les Réglages.",
    },
    connect: "Se connecter",
    driveOn: "Connecté : synchronisation activée",
    enableReminders: "Activer les rappels",
    remindersOn: "Les rappels sont activés",
    sampleTask: "Rendre le dossier",
    swipeRight: "Terminer",
    swipeLeft: "Supprimer",
  },

  // Équilibre : carte « Ta semaine » et écran « Bilan »
  balance: {
    cardTitle: "Ta semaine",
    anticipated: (n: number, total: number) =>
      `${n} tâche${s(n)} sur ${total} anticipée${s(n)}`,
    notEnough: "Termine quelques tâches pour voir ton équilibre.",
    open: "Ouvre le bilan",
    title: "Bilan",
    thisWeek: "Cette semaine",
    previousWeeks: "Les 4 semaines précédentes",
    weekOf: (date: string) => `Semaine du ${date}`,
    done: (n: number) => `${n} tâche${s(n)} terminée${s(n)}`,
    empty: "Aucune tâche terminée",
    barLabel: (parts: string) => `Tâches terminées : ${parts}`,
    part: (name: string, n: number) => `${name} ${n}`,
    insight:
      "Plus tu planifies, moins tu as d'urgences : une tâche « Planifier » faite à temps ne devient jamais urgente.",
  },

  // Revue de la semaine
  review: {
    title: "Revue de la semaine",
    open: "Faire la revue de la semaine",
    openNow: "Faire la revue maintenant",
    close: "Fermer la revue",
    progress: (step: number, total: number) => `Étape ${step} sur ${total}`,
    skip: "Passer",
    next: "Suivant",
    finish: "Terminer la revue",
    priority: "priorité de la semaine",
    someday: {
      title: "Si j'ai le temps",
      body: "Pour chaque tâche, décide si tu la gardes, la planifies ou l'archives.",
      empty: "Rien dans « Si j'ai le temps ». Passe à la suite.",
      keep: "Garder",
      plan: "Planifier",
      archive: "Archiver",
    },
    priorities: {
      title: "Tes priorités",
      body: "Choisis jusqu'à 3 tâches « Planifier » pour la semaine. Elles auront une étoile jusqu'à la fin de la semaine.",
      empty: "Aucune tâche à planifier pour l'instant.",
      count: (n: number, max: number) => `${n} sur ${max} choisie${s(n)}`,
    },
    delegated: {
      title: "Tâches confiées",
      body: "As-tu des nouvelles ? Marque ce qui est fait. Toujours en attente : tu seras relancé plus tard.",
      empty: "Aucune tâche confiée en attente.",
      done: "Fait",
      waiting: "Toujours en attente",
      to: (person: string) => `Confiée à ${person}`,
    },
    end: {
      title: "Revue terminée !",
      balance: "Ton équilibre cette semaine",
      streak: (n: number) => `${n} semaine${s(n)} de revue d'affilée`,
      back: "Terminer",
    },
  },

  // Délégation par message (partage natif, sans accès aux contacts)
  delegation: {
    send: (name: string | null) => (name ? `Envoyer à ${name}` : "Envoyer"),
    message: (name: string | null, title: string, due: string | null) =>
      `Salut${name ? ` ${name}` : ""}, peux-tu t'occuper de « ${title} »${due ? ` avant le ${due}` : ""} ? Merci !`,
    nudge: (name: string | null) => (name ? `Relancer ${name}` : "Relancer"),
    nudgeMessage: (title: string) => `Petit rappel : où en es-tu pour ${title} ?`,
  },

  // Étapes d'une tâche et répartition sur plusieurs jours
  steps: {
    section: "Étapes",
    add: "Ajouter",
    addPlaceholder: "Nouvelle étape",
    addLabel: "Ajouter une étape",
    titleLabel: (n: number) => `Étape ${n}`,
    check: (title: string) => `Cocher « ${title} »`,
    uncheck: (title: string) => `Décocher « ${title} »`,
    remove: (title: string) => `Supprimer l'étape « ${title} »`,
    reorder: (title: string) => `Déplacer « ${title} »`,
    moveUp: "Monter",
    moveDown: "Descendre",
    dragHint: "Appui long sur la poignée puis glisser pour changer l'ordre",
    dayNone: "Aucun",
    dayToday: "Aujourd'hui",
    dayTomorrow: "Demain",
    dayDate: "Date",
    dayOf: (title: string, day: string) => `Jour de « ${title} » : ${day}`,
    noDay: "Sans jour",
    time: "Heure du rappel",
    todayReminder: (time: string) => `Rappel aujourd'hui à ${time}`,
    tooLateToday: "Trop tard pour un rappel aujourd'hui",
    dayAt: (day: string, time: string) => `${day}, ${time}`,
    progress: (done: number, total: number) => `${done}/${total}`,
    progressLabel: (done: number, total: number) =>
      `${done} étape${s(done)} faite${s(done)} sur ${total}`,
    today: (title: string) => `Aujourd'hui : ${title}`,
    late: (title: string) => `En retard : ${title}`,
    stepDone: "Étape faite !",
    finishTitle: "Terminer la tâche ?",
    finishBody: "Toutes les étapes sont faites.",
    finishYes: "Terminer",
    finishNo: "Pas encore",
    split: "Répartir sur plusieurs jours",
    sessions: "Nombre de séances",
    sessionsValue: (n: number) => `${n} séances`,
    fewer: "Une séance de moins",
    more: "Une séance de plus",
    duration: "Durée par séance",
    durations: { 30: "30 min", 60: "1 h", 120: "2 h" } as Record<number, string>,
    from: "À partir de",
    fromToday: "Aujourd'hui",
    fromTomorrow: "Demain",
    weekdaysOnly: "Jours de semaine seulement",
    preview: "Aperçu",
    create: (n: number) => `Créer les ${n} séances`,
    session: (index: number, total: number, duration: string) => `Séance ${index}/${total} · ${duration}`,
  },

  // Lecture des tâches impossible au démarrage
  loadError: {
    title: "Impossible de lire tes tâches",
    body: "Tes tâches n'ont pas été modifiées. Réessaie ; si le problème continue, ferme complètement l'app puis rouvre-la.",
    retry: "Réessayer",
  },

  // Fiche : rappel qui tombe dans la plage silencieuse
  quietNotice: {
    message: (start: string, end: string, arrival: string) =>
      `Ce rappel tombe dans ta plage silencieuse (${start}–${end}) : il arrivera à ${arrival}.`,
    edit: "Modifier la plage",
    disable: "Désactiver la plage",
  },

  // Notifications refusées, fenêtre système plus disponible
  remindersCard: {
    body: "Active les rappels pour ne rien oublier",
    enable: "Activer",
  },

  permissionCard: {
    body: "Les notifications sont désactivées pour DoFirst. Sans elles, tes rappels n'arriveront pas.",
    openSettings: "Ouvrir les réglages",
    later: "Plus tard",
  },

  // Réglages › À propos : noter, partager, écrire au développeur
  about: {
    section: "À propos",
    rate: "Noter DoFirst",
    share: "Partager DoFirst",
    shareMessage: (url: string) =>
      `J'utilise DoFirst pour trier mes tâches entre l'urgent et l'important. Essaie-la : ${url}`,
    feedback: "Suggérer une idée / signaler un problème",
    feedbackSubject: "DoFirst : idée ou problème",
    feedbackBody: (version: string, system: string) =>
      `\n\n\n---\nDoFirst ${version}\n${system}`,
    noMailTitle: "Aucune app de messagerie",
    noMailBody: (email: string) => `Tu peux écrire à ${email}.`,
    version: (version: string) => `Version ${version}`,
  },

  // Sauvegarde : export et import des données
  backup: {
    section: "Sauvegarde",
    export: "Exporter mes données",
    import: "Importer une sauvegarde",
    filePrefix: "dofirst-sauvegarde",
    exportTitle: "Sauvegarde DoFirst",
    exportErrorTitle: "Export impossible",
    exportErrorBody: "Le fichier n'a pas pu être créé. Réessaie dans un instant.",
    invalidTitle: "Fichier non reconnu",
    invalidBody: "Ce fichier n'est pas une sauvegarde DoFirst valide. Rien n'a été modifié.",
    newerTitle: "Sauvegarde trop récente",
    newerBody:
      "Elle vient d'une version plus récente de DoFirst. Mets l'app à jour pour l'importer. Rien n'a été modifié.",
    tooLargeTitle: "Fichier trop volumineux",
    tooLargeBody: "Ce fichier dépasse 5 Mo : ce n'est pas une sauvegarde DoFirst. Rien n'a été modifié.",
    confirmTitle: "Importer cette sauvegarde ?",
    preview: (n: number, date: string) => `${n} tâche${s(n)}, sauvegarde du ${date}`,
    confirmBody: "Tes données actuelles seront remplacées. Une copie de secours est gardée sur ce téléphone.",
    replace: "Remplacer",
    doneTitle: "Sauvegarde importée",
    doneBody: (n: number) => `${n} tâche${s(n)} restaurée${s(n)}.`,
    importErrorTitle: "Import impossible",
    importErrorBody: "Les données n'ont pas pu être remplacées. Rien n'a été modifié.",
    undoImport: "Annuler le dernier import",
    undoConfirmTitle: "Annuler le dernier import ?",
    undoConfirmBody: (date: string) =>
      `Tes données reviennent à leur état d'avant l'import du ${date}. Les changements faits depuis seront perdus.`,
    // Copie de secours venue de la synchronisation : annulée par fusion
    undoSyncConfirmBody: (date: string) =>
      `Les tâches d'avant le ${date} reviennent sur ce téléphone, ajoutées aux données de Google Drive : rien n'est supprimé, ni ici ni sur tes autres téléphones.`,
    undoAction: "Restaurer",
    undoneTitle: "Import annulé",
    undoneBody: "Tes données d'avant l'import sont revenues.",
    undoErrorTitle: "Restauration impossible",
    undoErrorBody: "La copie de secours n'a pas pu être relue. Rien n'a été modifié.",
  },

  // Vue calendrier
  calendar: {
    open: "Ouvrir le calendrier",
    title: "Calendrier",
    today: "Aujourd'hui",
    previous: "Mois précédent",
    next: "Mois suivant",
    empty: "Rien de prévu ce jour.",
    noTime: "Sans heure",
    planned: "Prévue",
    step: (title: string) => `Étape : ${title}`,
    plannedHint: "Occurrence prévue d'une tâche récurrente, non modifiable",
  },

  // Dictée du titre (reconnaissance vocale du téléphone)
  voice: {
    start: "Dicter le titre",
    stop: "Arrêter la dictée",
    listening: "À l'écoute… parle maintenant",
    deniedTitle: "Micro non autorisé",
    deniedBody: "Pour dicter tes tâches, autorise le micro pour DoFirst dans les réglages du téléphone.",
    unavailableTitle: "Dictée indisponible",
    unavailableBody: "La reconnaissance vocale n'est pas disponible sur ce téléphone.",
    errorTitle: "Dictée interrompue",
    errorBody: "La reconnaissance vocale n'a pas pu démarrer. Réessaie dans un instant.",
  },

  // Saisie intelligente : suggestions tirées du titre
  smart: {
    due: (date: string) => `Échéance : ${date}`,
    apply: "Appliquer",
    dismiss: "Ignorer",
    urgent: "Le titre dit « urgent »",
    important: "Le titre dit « important »",
    turnOn: "Activer",
  },

  // Avancement, répartition, dictée rapide, Google Drive (présentation et restauration)
  progress: {
    label: "Avancement",
    value: (n: number) => `${n} %`,
    auto: "Calculé d'après les étapes cochées",
    manual: "Règle l'avancement à la main",
    hint: "Appui long : étapes et avancement",
    steps: "Étapes",
    close: "Fermer",
    changed: (n: number) => `Avancement : ${n} %`,
    stepUnchecked: "Étape décochée",
  },

  // Travail sur une tâche : Commencer, J'arrête ici, temps passé (1.7)
  work: {
    start: "Commencer",
    stop: "J'arrête ici",
    startLabel: (title: string) => `Commencer « ${title} »`,
    stopLabel: (title: string) => `Arrêter « ${title} » ici`,
    inProgress: "En cours",
    timeSpent: (duration: string) => `Temps passé : ${duration}`,
    duration: (hours: number, minutes: number) =>
      hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`,
    sheetTitle: "Où en es-tu ?",
    done: "J'en ai fait…",
    left: "Il me reste…",
    save: "Enregistrer",
    finished: "Terminé",
    stepsHint: "Avec des étapes, l'avancement suit les étapes cochées.",
    switching: (title: string) => `Avant de commencer « ${title} », dis où tu en es de la tâche en cours.`,
    stillTitle: "Tu travailles toujours dessus ?",
    stillBody: (title: string, duration: string) => `« ${title} » est en cours depuis ${duration}.`,
    stillYes: "Oui, je continue",
    stillNo: "J'ai arrêté",
    section: "Travail",
  },

  // Confirmation avant de terminer une tâche (1.7)
  confirmDone: {
    title: (title: string) => `Terminer « ${title} » ?`,
    yes: "Oui",
    no: "Non",
    again: "Encore une fois pour terminer",
  },

  splitModes: {
    label: "Répartition",
    consecutive: "Jours d'affilée",
    weekdays: "Certains jours de la semaine",
    dates: "Dates précises",
    datesHint: "Touche les jours voulus (2 à 14).",
    tooFew: "Choisis au moins 2 jours.",
    previousMonth: "Mois précédent",
    nextMonth: "Mois suivant",
  },

  quick: {
    dictate: "Dicter une nouvelle tâche",
  },

  driveCard: {
    body: "Synchronise tes tâches avec ton Google Drive (facultatif)",
    connect: "Se connecter",
  },

  driveRestore: {
    title: "Tâches restaurées",
    body: (date: string) => `Tes tâches ont été restaurées (sauvegarde du ${date}).`,
  },

  // Widgets de l'écran d'accueil (Android)
  widgets: {
    today: "Aujourd'hui",
    nothingToDo: "Rien à faire maintenant",
    nothingToday: "Rien de prévu aujourd'hui",
    more: (n: number) => `+ ${n} de plus`,
    check: (title: string) => `Cocher ${title}`,
  },

  // Synchronisation Google Drive (facultative)
  drive: {
    section: "Google Drive",
    intro: "Facultatif : synchronise tes tâches entre tes téléphones grâce à ton Google Drive, dans un dossier caché réservé à DoFirst.",
    connect: "Synchroniser avec Google Drive",
    account: (email: string) => `Compte : ${email}`,
    synced: (date: string) => `Synchronisé : ${date}`,
    never: "Pas encore synchronisé",
    syncing: "Synchronisation…",
    offline: "Hors ligne : nouvel essai plus tard",
    error: "Synchronisation impossible : nouvel essai plus tard",
    newer: "Mets DoFirst à jour : tes données en ligne viennent d'une version plus récente",
    syncNow: "Synchroniser maintenant",
    copies: "Revenir à une copie…",
    copiesHint: "Une copie par jour, gardée 5 jours. Touche-en une pour y revenir.",
    copy: (date: string, n: number | null) => (n === null ? date : `${date} · ${n} tâche${s(n)}`),
    noCopies: "Pas encore de copie.",
    copyConfirmTitle: "Revenir à cette copie ?",
    copyConfirmBody: (date: string) => `Tes tâches redeviendront celles du ${date}, sur tous tes téléphones synchronisés. Une copie de secours de ce téléphone est gardée (Réglages › Sauvegarde › « Annuler le dernier import »).`,
    copyAction: "Revenir à cette copie",
    copyDoneTitle: "Copie rétablie",
    copyDoneBody: "Tes autres téléphones la recevront à leur prochaine synchronisation.",
    auto: "Synchronisation automatique",
    autoHint: "10 s après chaque changement, à l'ouverture de l'app et quand tu la quittes.",
    signOut: "Se déconnecter",
    signOutTitle: "Se déconnecter de Google Drive ?",
    signOutBody: "La synchronisation s'arrête sur ce téléphone. Tes données en ligne et celles de ce téléphone sont gardées.",
    delete: "Supprimer mes données en ligne",
    deleteTitle: "Supprimer tes données en ligne ?",
    deleteBody: "Le fichier synchronisé, ses copies et les anciennes sauvegardes seront supprimés de ton Google Drive, et la synchronisation automatique sera coupée. Les données de ce téléphone ne changent pas. Déconnecte d'abord tes autres téléphones : sinon, ils renverront leurs données.",
    deleteErrorTitle: "Suppression impossible",
    deleteErrorBody: "Google Drive ne répond pas. Vérifie ta connexion internet et réessaie.",
    deletedTitle: "Données en ligne supprimées",
    deletedBody: "Il n'y a plus de données DoFirst dans ton Google Drive.",
    connectErrorTitle: "Connexion impossible",
    connectErrorBody: "La connexion à Google n'a pas abouti. Vérifie ta connexion internet et réessaie.",
    restoreErrorTitle: "Copie illisible",
    restoreErrorBody: "La copie n'a pas pu être lue. Vérifie ta connexion internet et réessaie. Rien n'a été modifié.",
    signedOutTitle: "Reconnexion nécessaire",
    signedOutBody: "L'accès à Google Drive a expiré ou a été retiré. Reconnecte-toi pour synchroniser.",
    syncErrorTitle: "Synchronisation impossible",
    syncErrorBody: "Google Drive ne répond pas. Vérifie ta connexion internet : DoFirst réessaiera tout seul. Tes données restent sur ce téléphone.",
    newerTitle: "Mise à jour nécessaire",
    newerBody: "Tes données en ligne viennent d'une version plus récente de DoFirst. Mets l'app à jour sur ce téléphone pour synchroniser. Rien n'a été modifié.",
    choiceTitle: "Des tâches des deux côtés",
    choiceBody: (online: number, here: number) => `Google Drive : ${online} tâche${s(online)}. Ce téléphone : ${here} tâche${s(here)}.\n\n« Fusionner » garde tout ; une tâche modifiée des deux côtés garde sa version la plus récente.`,
    merge: "Fusionner (recommandé)",
    replace: "Remplacer par Google Drive",
    keep: "Garder ce téléphone",
    close: "Fermer",
    cloud: {
      off: "Google Drive : non connecté. Toucher pour synchroniser",
      waiting: "Google Drive : pas encore synchronisé",
      synced: (date: string) => `Google Drive : synchronisé, ${date}`,
      syncing: "Google Drive : synchronisation en cours",
      offline: "Google Drive : hors ligne, nouvel essai plus tard",
      error: "Google Drive : synchronisation impossible",
    },
  },

  // Page « Comment ça marche »
  howTo: {
    title: "Comment ça marche",
    methodTitle: "La méthode d'Eisenhower",
    method: [
      "Avant d'agir, pose-toi deux questions : est-ce urgent ? est-ce important ? Les réponses rangent chaque tâche dans l'une des 4 cases de la matrice, et chaque case te dit quoi faire.",
      "Urgent veut dire que ça doit être fait aujourd'hui ou demain. Important veut dire que ça compte pour tes objectifs, ta santé, ton travail ou tes proches.",
      "Le but : passer plus de temps sur ce qui est important avant que ça devienne urgent. C'est la case « Planifier ».",
    ],
    quadrantsTitle: "Les 4 cases",
    examples: "Exemples",
    quadrants: {
      UI: {
        action: "Fais-le toi-même, maintenant. Ces tâches ne peuvent pas attendre.",
        examples: [
          "Envoyer le dossier qui doit partir ce soir",
          "Payer une facture qui expire demain",
          "Appeler le plombier pour une fuite",
        ],
      },
      INU: {
        action: "Choisis un moment pour t'y mettre. C'est ici que tu avances vraiment.",
        examples: [
          "Réviser un examen dans trois semaines",
          "Faire du sport",
          "Préparer un projet qui te tient à cœur",
        ],
      },
      UDI: {
        action: "Confie-le à quelqu'un, puis relance la personne si tu n'as pas de nouvelles.",
        examples: [
          "Demander à un collègue le compte rendu de la réunion",
          "Faire réserver le restaurant par un ami",
          "Laisser le garage s'occuper du contrôle technique",
        ],
      },
      NDNI: {
        action: "Seulement s'il te reste du temps. Pas de pression : garde-le pour un moment libre.",
        examples: [
          "Trier les vieilles photos du téléphone",
          "Réorganiser les icônes de ton écran d'accueil",
          "Regarder un épisode de plus",
        ],
      },
    } as Record<Category, { action: string; examples: string[] }>,
    weekTitle: "Ta semaine",
    week: [
      "La carte « Ta semaine », sur la matrice, montre dans quelles cases étaient les tâches que tu as terminées ces 7 derniers jours. Plus la part de « Planifier » est grande, plus tu anticipes. Les tâches terminées puis supprimées y restent comptées.",
      "Chaque semaine (par défaut le dimanche à 18 h), une notification t'invite à faire ta revue : trier « Si j'ai le temps », choisir jusqu'à 3 priorités et faire le point sur les tâches confiées.",
    ],
    gesturesTitle: "Les gestes de l'app",
    gestures: {
      openQuadrant: "Touche une case de la matrice pour voir ses tâches.",
      add: "Touche le bouton + pour créer une tâche. Depuis une case, les interrupteurs sont déjà réglés pour elle.",
      check: "Touche le rond d'une tâche pour la terminer : par défaut, touche-le deux fois (« Encore une fois pour terminer »). Réglages › Terminer une tâche propose aussi une fenêtre de confirmation ou un appui simple. Un appui sur le rond d'une tâche terminée la rouvre.",
      start: "« Commencer » (sur la carte, dans le panneau de l'appui long ou dans la fiche) met une tâche en cours et compte le temps passé. « J'arrête ici » te demande où tu en es.",
      swipeRight: "Glisse une tâche vers la droite pour la terminer.",
      swipeLeft: "Glisse une tâche vers la gauche pour la supprimer.",
      undo: "Après une action, « Annuler » reste affiché 8 secondes pour revenir en arrière (avec un lecteur d'écran, jusqu'à l'action suivante).",
      edit: "Touche une tâche pour la modifier.",
      menu: "Touche « … » sur une tâche pour la déplacer vers une autre case ou lancer un minuteur.",
      waiting: "Une tâche « Faire » restée sans réponse après sa relance propose « Reporter 1 h » et « Déplacer… ».",
      soonUrgent: "Une tâche « Planifier » dont l'échéance arrive dans moins de 48 h affiche « Bientôt urgente » et propose « Passer en Faire ». Un bandeau sur la matrice les rassemble.",
      late: "Échéance dépassée : la tâche « Planifier » passe toute seule dans « Faire », avec la puce « En retard ». « Annuler » la remet dans « Planifier ». Tu peux désactiver cette bascule dans les Réglages.",
      pastDue: "Bascule désactivée : une tâche « Planifier » dont l'échéance est passée propose « Passer en Faire ».",
      recurrence: "Dans « Planifier », « Répéter » crée la tâche suivante dès que tu termines celle-ci. « Annuler » la retire, « Arrêter de répéter » est dans la fiche.",
      done: "Une tâche terminée n'est pas effacée : elle est rangée sous « Terminées », en bas de sa case, d'où tu peux la rouvrir. « Vider les terminées » les supprime.",
      notification: "Dans une notification, « Fait » termine la tâche, « Reporter 1 h » repousse le rappel d'une heure et « Ouvrir » affiche sa case. Chaque bouton ouvre l'app.",
      balance: "Touche la carte « Ta semaine » pour ouvrir le bilan des 5 dernières semaines.",
      review: "Touche l'icône calendrier de la matrice pour faire la revue de la semaine à tout moment.",
      star: "Une étoile marque les priorités de la semaine, sur leur carte et dans la grille. Elle disparaît d'elle-même la semaine suivante.",
      send: "Dans la fiche d'une tâche « Déléguer », « Envoyer » ouvre le partage avec un message prêt pour la personne. Tu choisis l'appli et le destinataire.",
      nudge: "Dans la relance d'une tâche confiée ou à l'étape 3 de la revue, « Relancer » prépare un petit rappel à envoyer.",
      backup: "Réglages › Sauvegarde : « Exporter mes données » crée un fichier à garder où tu veux, « Importer une sauvegarde » le remet sur ce téléphone.",
      drive: "Icône nuage de la matrice : état de la synchronisation Google Drive, avec l'heure de la dernière. Touche-la pour te connecter, ou pour synchroniser maintenant. Réglages › Google Drive : copies des 5 derniers jours et déconnexion.",
      widget: "Widgets : garde le doigt sur un espace vide de l'écran d'accueil › Widgets › DoFirst, puis choisis « Faire », « Aujourd'hui » ou « Matrice ». Touche deux fois le rond d'une tâche pour la cocher sans ouvrir l'app (une fois si tu as choisi l'appui simple).",
      calendar: "Touche l'icône calendrier à chiffres de la matrice pour voir tes tâches mois par mois ; touche un jour pour sa frise horaire.",
      voice: "Touche le micro à côté du + (ou garde le doigt sur +) pour dicter une tâche ; dans la fiche, le micro du titre fait de même.",
      longPress: "Garde le doigt sur une tâche pour cocher ses étapes ou régler son avancement.",
      permission: "Rappels : la présentation propose de les activer. Si tu refuses, l'app ne te redemande pas à chaque lancement : quand tu actives un rappel, elle te propose de les autoriser ou d'ouvrir les réglages du téléphone. L'état s'affiche dans Réglages › Notifications.",
      quietHours: "Plage silencieuse (désactivée par défaut, à activer dans les Réglages) : les rappels qui tomberaient dedans arrivent à sa fin, et la fiche te prévient quand c'est le cas.",
      steps: "Dans la fiche, « Étapes » découpe une tâche : la carte affiche la progression « 2/5 » et l'étape du jour. Une étape d'un jour passé non faite est marquée en retard.",
      split: "« Répartir sur plusieurs jours » crée des séances (« Séance 1/5 · 1 h »…), une par jour, avec un rappel chacune.",
      stepReminder: "Dans le rappel d'une étape, « Fait » la coche et « Reporter à demain » la décale d'un jour. Quand la dernière étape est cochée, l'app propose de terminer la tâche.",
      language: "Réglages › Langue : « Automatique » suit la langue du téléphone, ou choisis l'une des 13 langues. Tout change aussitôt, notifications comprises.",
      info: "Touche une icône « i » pour une explication rapide.",
    },
  },

  // Messages de célébration, tirés au hasard quand une tâche est terminée
  celebrations: {
    UI: [
      "Et une urgence de moins !",
      "Réglé, et dans les temps.",
      "Pression retombée. Bien joué !",
      "Tu gères le feu comme un pro.",
      "C'était urgent, c'est fait.",
      "Une épine de moins dans le pied.",
      "Efficace ! Au suivant.",
      "Mission accomplie.",
      "Tu viens de t'enlever un poids.",
      "Rapide et précis. Bravo !",
    ],
    INU: [
      "Voilà ce qui fait avancer ta vie.",
      "Tu as pris de l'avance. Bravo !",
      "Important avant urgent : tu as tout compris.",
      "Une urgence évitée avant même d'exister.",
      "C'est comme ça qu'on construit.",
      "Ton futur toi te remercie.",
      "Organisé et serein. Bien joué !",
      "Un pas de plus vers tes objectifs.",
      "Moins de stress demain grâce à aujourd'hui.",
      "Ça, c'est de la vraie priorité.",
    ],
    UDI: [
      "Bien délégué, temps gagné.",
      "Tu n'as pas à tout faire seul.",
      "Le travail d'équipe, ça paie !",
      "Une tâche de moins sur tes épaules.",
      "Déléguer, c'est aussi s'organiser.",
      "Confié, suivi, terminé.",
      "Ton temps est précieux, tu le protèges.",
      "Bonne coordination !",
      "Et voilà, c'est réglé.",
      "Bien joué, chef d'orchestre.",
    ],
    NDNI: [
      "Petit plaisir, coché !",
      "Tu avais du temps, tu l'as bien utilisé.",
      "Bonus débloqué.",
      "Et en plus, tu fais ça !",
      "Rien d'obligatoire, et pourtant c'est fait.",
      "Le petit extra du jour.",
      "Une chose de plus, l'esprit léger.",
      "Joli bonus !",
      "Tu fais même les petits trucs, bravo.",
      "Coché, sans pression.",
    ],
  } as Record<Category, string[]>,

  notifications: {
    channel: "Rappels",
    actionDone: "Fait",
    actionSnooze: "Reporter 1 h",
    actionOpen: "Ouvrir",
    actionNudge: "Relancer",
    actionPostpone: "Reporter à demain",
    step: (title: string) => `Étape du jour : ${title}`,
    nag: "Toujours pas faite ?",
    nagCount: (index: number, total: number) => `Toujours pas faite ? Relance ${index}/${total}`,
    nagSnoozed: "Rappel reporté : toujours pas faite ?",
    dueSoon: (date: string) => `Échéance : ${date}`,
    dueReached: "Échéance atteinte, passer en Faire ?",
    dueEscalated: "Échéance atteinte : la tâche passe en Faire.",
    planSnoozed: "Rappel reporté : c'est le moment ?",
    delegate: (person: string | null) =>
      person ? `As-tu des nouvelles de ${person} ?` : "As-tu des nouvelles ?",
    delegateSnoozed: (person: string | null) =>
      person ? `Rappel reporté : des nouvelles de ${person} ?` : "Rappel reporté : des nouvelles ?",
    timerDone: "Minuteur terminé",
    weeklyReview: "5 minutes pour faire le point et choisir tes priorités.",
  },
};

export type Translations = typeof fr;
