// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 35bc31cfb21741ed902f77ee3bbc1a2ad10703d0184734e671bdb20afab0bbaf
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "fr",
  "gemaakt": "2026-12-26T00:21:28.156Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 380,
  "vertaald": 338,
  "steekproef": {
    "gekozen": 20,
    "klopt": 20,
    "percentage": 100
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeelsLijst<WerkgeverKleinDict> = {
 "hulp": {
  "knop": "Aide",
  "titel": "Centre d'aide",
  "onder": "Tout pour bien travailler avec ZekerFlex",
  "zoek": "Que cherches-tu ?",
  "sluit": "Fermer",
  "terug": "Retour",
  "tabs": {
   "home": "Accueil",
   "hulp": "Aide",
   "nieuws": "Actualités"
  },
  "home": {
   "vragen": [
    "Questions fréquentes",
    "Des réponses rapides à ce que les entreprises demandent le plus"
   ],
   "handleidingen": [
    "Guides",
    "Expliqués étape par étape dans notre base de connaissances"
   ],
   "chat": [
    "Discute avec nous",
    "Contact direct avec notre équipe"
   ],
   "mail": [
    "Écris-nous",
    "Quelque chose ne marche pas ? Nous t'aidons."
   ],
   "feedback": [
    "Donne-nous ton avis",
    "Que peut-on améliorer ? Nous lisons tout."
   ],
   "community": [
    "Communauté ZekerFlex",
    "Actualités, questions et idées dans notre groupe"
   ],
   "status": {
    "titel": "Statut",
    "ok": "Tout fonctionne comme prévu",
    "traag": "Une partie fonctionne plus lentement que d'habitude",
    "storing": "Il y a une panne ; nous y travaillons",
    "onbekend": "Vérifie si tout fonctionne"
   }
  },
  "hulp": {
   "titel": "Questions fréquentes",
   "leeg": "Aucune réponse trouvée pour « {q} ».",
   "vraagHet": "Pose ta question dans le chat",
   "alles": "Toutes les questions fréquentes sur le site"
  },
  "feedback": {
   "titel": "Donne-nous ton avis",
   "uitleg": "Que penses-tu de ZekerFlex pour les entreprises ? Qu'est-ce qui manque ou qu'est-ce qui n'est pas pratique ? Ton message arrive à notre équipe.",
   "veld": "Ton avis",
   "plaatshouder": "P. ex. j'aimerais avoir un aperçu de…",
   "stuur": "Envoyer",
   "bezig": "Envoi…",
   "klaar": "Merci ! Notre équipe lit ton message.",
   "fout": "L'envoi a échoué. Réessaie dans un instant.",
   "teKort": "Écris un peu plus, nous te comprendrons mieux."
  },
  "nieuws": {
   "titel": "Nouveautés dans l'appli",
   "nieuw": "Nouveau"
  },
  "rondleiding": [
   "Visite guidée de l'appli",
   "Où tout trouver et comment ça marche, en quelques étapes."
  ],
  "kennis": {
   "titel": "De la base de connaissances",
   "alles": "Centre d'aide pour les employeurs sur le site"
  },
  "vragen": [
   {
    "v": "Comment publier une mission ?",
    "a": "Sur Ton démarrage, choisis le bouton Publier une mission. Indique ce qu'il faut faire, quand et où, et quel tarif tu proposes. Les travailleurs qui correspondent à la mission la voient ensuite et peuvent postuler.",
    "link": {
     "label": "Publier une mission"
    }
   },
   {
    "v": "Pourquoi ZekerFlex demande-t-il les informations de mon entreprise ?",
    "a": "Publier une mission et voir les candidatures est possible tout de suite, sans vérification ; sur Ton démarrage, tu vois où tu en es. Quand tu choisis un freelance, nous demandons encore quelques informations : ton numéro KVK (hors des Pays-Bas, ton numéro de TVA ou d'immatriculation), le nom de ton entreprise, une personne de contact et la personne qui signe le contrat. Les travailleurs savent ainsi que tu es une vraie entreprise. Ton choix est conservé et tu reçois une notification dès que tu peux planifier.",
    "link": {
     "label": "Aller à Ton démarrage"
    }
   },
   {
    "v": "Comment choisir qui je planifie ?",
    "a": "Ouvre la mission sous Missions. Tu y vois qui a postulé. Choisis le travailleur que tu veux planifier. Tu peux d'abord lui envoyer un message dans le Chat.",
    "link": {
     "label": "Aller à Missions"
    }
   },
   {
    "v": "Puis-je redemander des travailleurs dont je suis satisfait ?",
    "a": "Enregistre-les dans Favoris. Les travailleurs qui te suivent reçoivent en outre une notification dès que tu publies une nouvelle mission.",
    "link": {
     "label": "Aller à Favoris"
    }
   },
   {
    "v": "Comment valider les heures ?",
    "a": "Après une mission, le travailleur envoie ses heures. Sous Valider les heures, tu vois ce qui est en attente. Seules les heures validées sont facturées. Tu ne veux pas cliquer à chaque fois ? Active la validation automatique à cet endroit.",
    "link": {
     "label": "Aller à Valider les heures"
    }
   },
   {
    "v": "Où trouver mes factures et comment les payer ?",
    "a": "Sous Factures, tu trouves toutes tes factures. La facture et la page de paiement indiquent comment payer, y compris par virement bancaire. Si tu fais un virement, ZekerFlex marque la facture comme payée dès que le montant est crédité.",
    "link": {
     "label": "Aller à Factures"
    }
   },
   {
    "v": "Comment avoir rapidement une vue sur mes frais de personnel et mes salles ?",
    "a": "Ouvre Vue d'ensemble de l'entreprise. Choisis ton type d'entreprise, charge le jeu d'exemple et saisis tes chiffres : le personnel avec les ETP et les coûts, tes salles (par exemple le nombre de cabinets de consultation) et leur taux d'occupation par tranche de la journée. Tu vois alors la part des frais de personnel, le nombre de salles dont tu as vraiment besoin au moment le plus chargé, quand c'est chargé ou calme et ce que cela signifie pour ton aménagement et ton effectif.",
    "link": {
     "label": "Aller à Vue d'ensemble de l'entreprise"
    }
   },
   {
    "v": "Comment contacter un travailleur ?",
    "a": "Par le Chat. En plus du texte, tu envoies des photos et des documents, tu partages un lieu (aussi en direct), tu programmes un message pour plus tard et tu crées un rendez-vous auquel on peut s'inscrire.",
    "link": {
     "label": "Aller au Chat"
    }
   },
   {
    "v": "Un collègue peut-il aussi se connecter ?",
    "a": "Oui. Invite tes collègues sur la page Équipe. Ils se connectent avec leur propre compte.",
    "link": {
     "label": "Aller à Équipe"
    }
   },
   {
    "v": "Comment bloquer un travailleur ?",
    "a": "Sous Bloqués, tu gères les travailleurs que tu ne veux plus voir sur tes missions. Un travailleur bloqué ne peut pas non plus démarrer une nouvelle conversation avec toi.",
    "link": {
     "label": "Aller à Bloqués"
    }
   },
   {
    "v": "Où trouver les modèles de contrat ?",
    "a": "Sous Modèles de contrat, tu trouves les contrats que tu peux utiliser, et sous Conformité, tu vois ce que tu dois régler pour les travailleurs dans ta situation.",
    "link": {
     "label": "Aller à Modèles de contrat"
    }
   },
   {
    "v": "Comment recevoir des notifications ?",
    "a": "La cloche en haut montre ce qui est nouveau, par exemple une candidature à une mission ou des heures en attente. Active les notifications sur ton téléphone dans Paramètres, et tu les reçois même quand ZekerFlex est fermé.",
    "link": {
     "label": "Aller à Paramètres"
    }
   },
   {
    "v": "Un problème avec un travailleur ou une mission. Qui m'aide ?",
    "a": "Envoie-nous un message via Discute avec nous ; nous t'aidons au plus vite. C'est à propos de la mission elle-même, comme les horaires ou l'adresse ? Envoie alors un message au travailleur dans le Chat.",
    "link": {
     "label": "Discute avec nous"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15 novembre 2026",
    "titel": "Nouveau : Vue d'ensemble de l'entreprise",
    "tekst": "Saisis ton personnel, tes coûts et tes salles en quelques minutes. Tu vois la part de tes frais de personnel, le nombre de salles dont tu as vraiment besoin au moment le plus chargé, quand elles sont occupées et ce que tu peux améliorer.",
    "link": {
     "label": "Aller à Vue d'ensemble de l'entreprise"
    }
   },
   {
    "datum": "15 novembre 2026",
    "titel": "Plus de possibilités dans le chat",
    "tekst": "Envoie des stickers, partage ta position en direct (15 minutes, 1 heure ou 8 heures), programme un message pour plus tard, publie un statut de 24 heures, partage un contact sous forme de carte et crée un rendez-vous auquel on peut s'inscrire. Tu retrouves tout dans le Chat.",
    "link": {
     "label": "Aller au Chat"
    }
   },
   {
    "datum": "14 novembre 2026",
    "titel": "Payer par virement bancaire",
    "tekst": "La facture et la page de paiement indiquent désormais aussi comment payer par virement. Une fois le montant crédité, ZekerFlex marque la facture comme payée.",
    "link": {
     "label": "Aller à Factures"
    }
   },
   {
    "datum": "14 novembre 2026",
    "titel": "Ta mission est conservée à l'inscription",
    "tekst": "Si tu commences une mission avant d'avoir un compte, elle t'attend après ton inscription. Tu n'as pas besoin de la remplir à nouveau."
   },
   {
    "datum": "10 novembre 2026",
    "titel": "Le nom de ton entreprise figure sur chaque mission",
    "tekst": "Les travailleurs voient pour quelle entreprise ils travaillent sur chaque mission et dans leurs notifications, même si la mission est à une autre adresse."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "lundi",
   "mardi",
   "mercredi",
   "jeudi",
   "vendredi",
   "samedi",
   "dimanche"
  ],
  "dagdelen": [
   {
    "naam": "matin",
    "tijd": "de 6 h à 12 h"
   },
   {
    "naam": "après-midi",
    "tijd": "de 12 h à 18 h"
   },
   {
    "naam": "soir",
    "tijd": "de 18 h à 24 h"
   }
  ],
  "overig": "Autre",
  "pagina": {
   "titel": "Vue d'ensemble de l'entreprise",
   "eyebrow": "Analyse",
   "subtitel": "Saisis ton personnel, tes coûts et tes salles en quelques minutes. Tu vois ce que coûte ton personnel, combien de salles il te faut vraiment, quand c'est chargé et ce que tu peux améliorer."
  },
  "tabs": {
   "label": "Sections de la vue d'ensemble de l'entreprise",
   "resultaat": "Résultat",
   "gegevens": "Données",
   "personeel": "Personnel",
   "ruimtes": "Salles",
   "bezetting": "Occupation"
  },
  "voortgang": {
   "titel": "Ton tableau est-il complet ?",
   "aria": "Degré d'exhaustivité des données saisies",
   "hint": "Une estimation suffit. Plus tu complètes, plus nos conclusions sont précises."
  },
  "balk": {
   "bewaar": "Enregistrer",
   "bezig": "Enregistrement…",
   "gewijzigd": "Tu as des modifications non enregistrées.",
   "klaar": "Tout est enregistré.",
   "bewaard": "Enregistré.",
   "fout": "L'enregistrement a échoué. Réessaie dans un instant.",
   "alleenLezen": "Tu peux consulter ces données. Un administrateur ou un responsable local peut les modifier."
  },
  "start": {
   "titel": "Commence par ton type d'entreprise",
   "tekst": "Dans Données, choisis ton type d'entreprise et charge un jeu d'exemple : les salles et les groupes de personnel correspondants y sont alors déjà. Tu saisis les nombres et les chiffres ; nous calculons ce qui en découle.",
   "knop": "Aller à Données"
  },
  "kpi": {
   "personeelPct": "Frais de personnel, % du chiffre d'affaires",
   "kostenPerFte": "Coût par ETP",
   "ruimtes": "Salles",
   "gemBezetting": "Occupation moyenne",
   "omzetPerFte": "Chiffre d'affaires par ETP",
   "huurPct": "Loyer, % du chiffre d'affaires",
   "omzetPerM2": "Chiffre d'affaires par m²",
   "m2PerFte": "m² par ETP",
   "perJaar": "{bedrag} par an",
   "doel": "objectif {pct} %",
   "fte": "{n} ETP",
   "m2Samen": "{n} m² au total",
   "vulPersoneelOmzet": "Saisis le personnel et le chiffre d'affaires",
   "vulFte": "Saisis les ETP dans Personnel",
   "vulOppervlakte": "Saisis la surface pour les m²",
   "vulDrukte": "Saisis l'affluence dans Occupation",
   "overOpen": "sur les tranches ouvertes, {n} type(s) de salle renseigné(s)",
   "kerncijfers": "Chiffres clés",
   "meer": "Plus de chiffres"
  },
  "signalen": {
   "kop": "Ce qui ressort",
   "leeg": "Rien de particulier pour l'instant. Complète davantage et nous regarderons avec toi.",
   "aandacht": "Attention",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Ajoute tes salles",
     "waarom": "Sans salles, nous ne pouvons rien dire sur l'occupation ou l'agencement. Dans Salles, choisis un jeu d'exemple pour ton type d'entreprise ou ajoute-les toi-même."
    },
    "geen-bezetting": {
     "titel": "Indique quand tes salles sont occupées",
     "waarom": "Tu as des salles, mais tu n'as pas encore indiqué à quel point elles sont remplies. Dans Occupation, saisis pour chaque salle un pourcentage par tranche de la journée (une estimation suffit), et tu verras où il reste de la capacité."
    },
    "personeel-boven-doel": {
     "titel": "Les frais de personnel dépassent ton objectif de {teveel} points",
     "waarom": "Tes frais de personnel représentent {pct} % de ton chiffre d'affaires, ton objectif est de {doel} %. Regarde les moments où il y a plus de monde que nécessaire (voir le planning ci-dessous) et n'emploie des travailleurs flexibles qu'aux moments chargés.",
     "waaromAnders": "Tes frais de personnel représentent {pct} % de ton chiffre d'affaires, ton objectif est de {doel} %. Cela fait environ {bedrag} par an. Regarde les moments où il y a plus de monde que nécessaire (voir le planning ci-dessous) et n'emploie des travailleurs flexibles qu'aux moments chargés.",
     "actie": "Publier une mission pour un moment chargé"
    },
    "personeel-binnen-doel": {
     "titel": "Frais de personnel dans ton objectif",
     "waarom": "{pct} % de ton chiffre d'affaires, ton objectif est de {doel} %."
    },
    "personeel-doel": {
     "titel": "Les frais de personnel représentent {pct} % de ton chiffre d'affaires",
     "waarom": "Fixe un objectif pour ce pourcentage dans Données, et nous te montrerons si tu es au-dessus ou en dessous. Nous ne comparons pas avec d'autres entreprises : le résultat dépend trop de ton type d'activité."
    },
    "personeel-omzet": {
     "titel": "Saisis ton chiffre d'affaires pour la part des frais de personnel",
     "waarom": "Nous avons le personnel, mais pas encore de chiffre d'affaires (ou de budget) annuel. Sans cela, nous ne pouvons pas calculer le pourcentage."
    },
    "rustig": {
     "titel": "{naam} est occupé à {gemiddeld} % en moyenne",
     "waarom": "C'est sous la limite de {grens} % que nous utilisons tant que tu ne fixes pas d'objectif. Tu peux partager l'usage avec un autre service, y prévoir d'autres activités ou lui donner une autre destination.",
     "waaromAnders": "C'est sous ton objectif de {grens} %. Tu peux partager l'usage avec un autre service, y prévoir d'autres activités ou lui donner une autre destination.",
     "erbij": "Ensemble, ces salles sont vides environ {uren} heures par semaine pendant tes heures d'ouverture."
    },
    "minder-nodig": {
     "titel": "{naam} : au moment le plus chargé, il t'en faut {nodig} sur {aantal}",
     "waarom": "Le moment le plus chargé est {plek} ({pct} % d'occupation). Il reste alors {leeg} libres. Cela ne veut pas dire qu'il faut s'en débarrasser : vérifie si tu peux étaler les pics et utiliser l'espace autrement."
    },
    "vol": {
     "titel": "{naam} est à {pct} % le {plek}",
     "waarom": "À ce moment, il ne reste presque pas de place pour un dépassement ou un rendez-vous en plus. Vois si tu peux répartir ce moment sur des tranches plus calmes."
    },
    "spreiding": {
     "titel": "L'affluence est inégalement répartie sur la semaine",
     "waarom": "La tranche la plus chargée est {piekPlek} ({piekPct} %), la plus calme {dalPlek} ({dalPct} %) : {verschil} points d'écart. Si tu as besoin de plus de monde au pic et de moins au creux, tu peux faire appel à des travailleurs flexibles au pic plutôt qu'à du personnel fixe.",
     "actie": "Publier une mission pour le pic"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² de surface par ETP",
     "waarom": "Tu as {m2} m² de salles et {fte} ETP. Compare ce chiffre avec une année précédente ou avec un autre de tes lieux ; nous ne donnons pas de norme générale."
    }
   }
  },
  "rooster": {
   "kop": "Quand c'est chargé",
   "uitleg": "Occupation moyenne de toutes tes salles par tranche de la journée. Plus c'est foncé, plus c'est chargé ; un tiret signifie fermé ou non renseigné.",
   "piekDal": "Le moment le plus chargé est {piek} ({piekPct} %), le plus calme {dal} ({dalPct} %).",
   "gesloten": "fermé ou non renseigné",
   "bezet": "{pct} % d'occupation",
   "caption": "Occupation moyenne par jour et tranche de la journée"
  },
  "perRuimte": {
   "kop": "Par salle",
   "caption": "Occupation et capacité par salle",
   "ruimte": "Salle",
   "aantal": "Nombre",
   "gemBezet": "Occup. moy.",
   "nodig": "Besoin au pic",
   "leeg": "Vide au pic",
   "uren": "Heures vides par semaine",
   "noot": "Tout ce qui précède vient de tes propres saisies ; nous ne comparons pas avec d'autres entreprises."
  },
  "gegevens": {
   "bedrijfKop": "De quel type d'entreprise s'agit-il ?",
   "soort": "Type d'entreprise",
   "soortUitleg": "Cela nous permet de préremplir les noms des salles et des groupes de personnel. Tu saisis les nombres et les chiffres.",
   "jaar": "De quelle année sont les chiffres ?",
   "voorbeeld": "Charger le jeu d'exemple pour {soort}",
   "vervangVraag": "Cela remplace tes salles et groupes de personnel actuels par les noms du jeu d'exemple. Les nombres et l'occupation saisis seront perdus. Continuer ?",
   "ja": "Oui, remplacer",
   "nee": "Non, laisser tel quel",
   "geldKop": "Argent",
   "geldUitleg": "Par an, en euros entiers. Une estimation suffit.",
   "omzet": "Chiffre d'affaires ou budget",
   "personeelskosten": "Total des frais de personnel",
   "personeelskostenUitleg": "Seulement si tu ne les saisis pas par groupe dans Personnel. Inclus les charges patronales.",
   "huur": "Loyer des salles",
   "perJaarEenheid": "€ par an",
   "doelenKop": "Tes propres objectifs",
   "doelenUitleg": "Où veux-tu aller ? Nous comparons avec ton propre objectif, pas avec d'autres entreprises. Tu peux laisser vide.",
   "doelPersoneel": "Objectif pour les frais de personnel",
   "doelPersoneelEenheid": "% du chiffre d'affaires",
   "doelBezetting": "Objectif d'occupation des salles",
   "doelBezettingEenheid": "% occupé",
   "doelBezettingUitleg": "Les salles dont la moyenne est plus basse reçoivent un signal. Sans objectif, nous utilisons 40 %.",
   "openKop": "Quand es-tu ouvert ?",
   "openUitleg": "Coche les tranches de la journée où tes salles sont utilisées. Seules celles-ci comptent dans l'occupation.",
   "openCaption": "Tranches ouvertes par jour",
   "openLabel": "{dag} {deel} ouvert"
  },
  "personeel": {
   "uitleg": "Groupes de personnel avec leurs ETP (équivalents temps plein) et ce qu'ils coûtent par an, charges patronales comprises. Tu ne connais que le total ? Saisis-le dans Données.",
   "groep": "Groupe",
   "fte": "Nombre d'ETP",
   "kosten": "Coûts",
   "verwijder": "Supprimer le groupe {naam}",
   "leeg": "Pas encore de groupes. Ajoutes-en un ou charge un jeu d'exemple dans Données.",
   "voeg": "+ Ajouter un groupe"
  },
  "ruimtes": {
   "uitleg": "Une ligne par type de salle. Tu as 12 cabinets de consultation identiques ? Alors une ligne avec le nombre 12. La surface est celle d'une salle. Le service et l'étage aident à voir comment tout est agencé.",
   "naam": "Nom",
   "soort": "Type",
   "soortUitleg": "Par exemple cabinet de consultation ou salle de classe",
   "aantal": "Nombre",
   "m2": "Surface par salle",
   "plekken": "Places par salle",
   "plekkenUitleg": "Chaises, lits ou postes de travail",
   "afdeling": "Service",
   "verdieping": "Étage",
   "notitie": "Note",
   "notitieUitleg": "Par exemple : jouxte la salle d'attente",
   "verwijder": "Supprimer la salle {naam}",
   "leeg": "Pas encore de salles. Ajoutes-en une ou charge dans Données un jeu d'exemple pour ton type d'entreprise.",
   "voeg": "+ Ajouter une salle",
   "nieuwNaam": "Nouvelle salle",
   "nieuweGroep": "Nouveau groupe"
  },
  "bezetting": {
   "uitleg": "Quel pourcentage des salles (de ce type) est en moyenne occupé dans chaque tranche de la journée ? Une estimation suffit. Ne remplis pas les tranches où tu n'es pas ouvert ; ouvre-les dans Données si ce n'est pas exact.",
   "eerst": "Ajoute d'abord des salles dans Salles.",
   "ruimte": "Salle",
   "vul": "Remplir toutes les tranches ouvertes avec (%)",
   "vulKnop": "Remplir",
   "kopieer": "Copier sur toutes les salles",
   "geenOpen": "Aucune tranche n'est ouverte. Indique dans Données quand tu es ouvert.",
   "caption": "Occupation de {naam} par jour et tranche de la journée, en pourcentage",
   "cel": "{naam}, {dag} {deel}, pourcentage d'occupation{gesloten}",
   "gesloten": "(fermé)"
  }
 },
 "rondleiding": {
  "stap": "Étape {n} sur {m}",
  "volgende": "Suivant",
  "vorige": "Précédent",
  "overslaan": "Passer",
  "klaar": "Terminé",
  "opnieuw": [
   "Visite guidée de l'appli",
   "Où tout trouver et comment ça marche, en quelques étapes."
  ],
  "stappen": {
   "welkom": [
    "Bienvenue sur ZekerFlex",
    "En quelques étapes, nous te montrons où tout trouver en tant qu'entreprise : publier des missions, choisir des personnes, valider les heures et payer. Tu peux passer à tout moment."
   ],
   "klus": [
    "Publier une mission",
    "Choisis Publier une mission, indique ce qu'il faut faire, quand et où, et quel tarif tu proposes. Les travailleurs correspondants la voient ensuite. Tu retrouves toutes tes missions sous Missions."
   ],
   "inplannen": [
    "Planifier quelqu'un",
    "Ouvre une mission sous Missions : tu y vois qui a postulé. Choisis le travailleur que tu veux planifier. Tu peux d'abord envoyer un message dans le Chat. Si tu choisis quelqu'un et que ton entreprise n'est pas encore vérifiée, nous demandons d'abord quelques informations sur ton entreprise ; ton choix est conservé."
   ],
   "uren": [
    "Valider les heures",
    "Ensuite, le travailleur envoie ses heures. Sous Valider les heures, tu les valides ou les corriges. Seules les heures validées sont facturées ; tu peux y activer la validation automatique."
   ],
   "facturen": [
    "Factures et paiement",
    "Sous Factures, tu trouves toutes tes factures. Tu peux payer en ligne ou par virement bancaire ; la marche à suivre figure sur la facture et la page de paiement."
   ],
   "chat": [
    "Chat avec les travailleurs",
    "Dans le Chat, tu envoies des messages, des photos et des documents, tu partages un lieu, tu programmes un message pour plus tard ou tu crées un rendez-vous auquel on peut s'inscrire."
   ],
   "hulp": [
    "Aide et guides",
    "Avec le point d'interrogation, tu trouves les questions fréquentes, les actualités, les guides et le chat avec notre équipe. Le Centre d'aide est aussi dans le menu. Tu peux toujours y relancer la visite guidée."
   ]
  }
 },
 "kaart": {
  "title": "Ta première mission",
  "sub": "Encore {nog} étapes sur {totaal}, environ {min} min.",
  "stepOf": "Étape {n} sur {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "nous te préviendrons",
  "optional": "astuce",
  "start": "Continuer"
 },
 "stappen": {
  "org": {
   "title": "Dis-nous quel type d'entreprise tu es",
   "why": "Ainsi, pour chaque nouvelle mission, nous te montrons les candidats adaptés."
  },
  "adres": {
   "title": "Confirme l'adresse de ton lieu de travail",
   "why": "Les freelances voient où ils viendront travailler, et nous calculons leur temps de trajet jusqu'à ton adresse."
  },
  "profiel": {
   "title": "Vérifie ton profil d'entreprise",
   "why": "Nom de l'entreprise, coordonnées et logo : les freelances voient tout de suite qui tu es."
  },
  "email": {
   "title": "Confirme ton adresse e-mail",
   "why": "Nous savons ainsi que c'est bien ton adresse. Sans confirmation, nous n'envoyons pas de notifications sur les candidatures et les heures."
  },
  "klus": {
   "title": "Publie ta première mission",
   "why": "Publier une mission prend quelques minutes. Elle est tout de suite en ligne et les freelances de ta région peuvent y postuler."
  },
  "reacties": {
   "title": "Regarde les candidatures pour ta mission",
   "why": "Dès qu'un freelance postule, tu reçois une notification. Tu vois qui c'est, combien de fois il s'est présenté et ce qu'il demande."
  },
  "kiezen": {
   "title": "Choisis un freelance",
   "why": "Choisis qui tu veux planifier. Nous demandons alors encore quelques informations sur ton entreprise, et ton choix est conservé."
  },
  "afronden": {
   "title": "Termine ton démarrage",
   "why": "Dès que tu as planifié quelqu'un, ton démarrage est terminé."
  }
 },
 "samen": {
  "groep": {
   "planning": "Planning",
   "uren": "Heures",
   "werkers": "Mes travailleurs",
   "regels": "Règles et contrats",
   "cijfers": "Chiffres",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Calendrier",
   "week": "Planning de la semaine",
   "planner": "Planificateur d'horaires",
   "agenda": "Agenda",
   "uren": "Valider",
   "inchecken": "Pointer avec un QR code",
   "favorieten": "Favoris",
   "bewaard": "Enregistrés",
   "geblokkeerd": "Bloqués",
   "compliance": "Conformité",
   "rapportages": "Rapports",
   "inkaart": "Vue d'ensemble de l'entreprise",
   "berichten": "Messages",
   "assistent": "Assistant"
  }
 },
 "melding": {
  "tegenbodTitel": "Nouvelle contre-offre",
  "tegenbodBody": "{naam} propose € {tarief}/h pour {dienst}.",
  "reactieTitel": "Nouvelle candidature",
  "reactieBody": "{naam} veut faire {dienst}. Choisis avant le début de la mission.",
  "urenEen": "{n} feuille d'heures à valider",
  "urenMeer": "{n} feuilles d'heures à valider",
  "urenBody": "Valide-les pour que tes travailleurs puissent lancer leur paiement.",
  "nietVolTitel": "Shift pas encore complet",
  "nietVolBody": "{dienst} : {vrij} place(s) libre(s), début dans {uren} h."
 },
 "aanbreng": {
  "tipVan": "Tu t'inscris grâce à une recommandation de {naam}, un travailleur chez ZekerFlex.",
  "tipVanWerker": "Tu t'inscris grâce à la recommandation d'un travailleur chez ZekerFlex."
 }
};
