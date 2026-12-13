# Plan de preuves de concept matérielles (Phase 4)

*Aucun de ces tests n'a encore été réalisé : ils exigent l'autoradio et, pour certains, le véhicule. Chaque résultat sera consigné dans `docs/TEST_REPORT.md` avec la date, le matériel et les observations brutes. Les décisions marquées « dépend d'un test » (`ARCHITECTURE_DECISIONS.md`) attendent ces résultats.*

## Règles de sécurité (pour tous les tests)

- **Véhicule à l'arrêt**, frein de stationnement serré. Les essais en roulant sont faits par un passager, jamais par le conducteur.
- **Aucune** modification système, aucun accès root, aucun flashage, aucun raccordement électrique.
- OBD en **lecture seule** (liste blanche ADR-005) ; aucun effacement de défaut.
- Le mode lanceur (P-02) est essayé en **« une seule fois »** seulement, après avoir vérifié la caméra de recul.
- **Aucun achat** n'est fait avant les tests sans matériel (P-06, P-09).

## Outil intégré : Réglages › Tests autoradio

L'APK contient une section de test, additive et sans effet sur le reste de l'application. Elle s'appuie sur un greffon natif `AppLauncher`. Ce greffon est **compilé mais jamais exécuté sur l'autoradio**.

| Fonction | Sert à |
|---|---|
| Fiche de l'appareil : fabricant, modèle, Android, API, écran, WebView, capteurs déclarés (GPS, Bluetooth, USB hôte, image dans l'image, fenêtres libres) | P-08, identification de l'autoradio |
| Waze : présence, version, bouton « Lancer » | P-01 |
| Chronomètre de retour : temps écoulé entre un lancement et le retour de Polo OS au premier plan, et si l'application a été redémarrée entre-temps | P-02 |
| Liste des applications lançables (nom et paquet), avec un bouton « Ouvrir » | P-03 (repérer l'application téléphone, la musique, la projection) |

Rien n'est envoyé ni enregistré : la liste des applications est seulement affichée.

---

## P-01 — Lancement de Waze

| | |
|---|---|
| Objectif | Ouvrir Waze depuis Polo OS en un toucher ; afficher un état clair s'il est absent |
| Prérequis | Waze installé sur l'autoradio (sinon, tester l'état « Non installée ») |
| Procédure | 1. Réglages › Tests autoradio › Waze : noter « installée » et la version. 2. « Lancer Waze » ; chronométrer l'ouverture (à froid, puis à chaud). 3. Désinstaller ou désactiver Waze si l'utilisateur l'accepte, sinon tester avec un paquet absent. |
| Mesures | Paquet réel, délai d'ouverture à froid et à chaud, messages d'erreur |
| Réussite | Waze s'ouvre en moins de 3 s à chaud ; l'absence est signalée sans plantage |
| Décide | D-02 (paquet, bloc `<queries>`), raccourci du dock |

## P-02 — Retour vers Polo OS et multitâche

| | |
|---|---|
| Objectif | Mesurer comment revenir à Polo OS après Waze, et ce que l'autoradio permet (modes A, B, C) |
| Procédure | 1. Lancer Waze depuis l'outil, revenir par le bouton d'accueil de l'autoradio, puis par les applications récentes, puis par le bouton retour : noter le nombre de gestes et le temps affiché par le chronomètre. 2. Noter si Polo OS a été **redémarré** (l'outil l'indique). 3. Laisser Waze 10 min au premier plan, revenir : l'état de Polo OS est-il conservé ? Un trajet en cours continue-t-il de s'enregistrer ? 4. Chercher dans les menus de l'autoradio un écran partagé ou des fenêtres flottantes ; essayer Waze + Polo OS côte à côte. 5. *(Seulement avec accord)* **Test lanceur « une seule fois »** : version de test avec l'alias HOME activé, appui sur Accueil, choix « une seule fois ». Vérifier la caméra de recul (marche arrière engagée, véhicule à l'arrêt), puis le retour au lanceur du fabricant. |
| Mesures | Gestes et temps de retour, redémarrages, conservation de l'état, disponibilité du multi-fenêtre et de l'image dans l'image, comportement de la caméra de recul |
| Réussite | Retour en un geste et moins de 2 s, sans redémarrage de Polo OS |
| Décide | D-03 (option lanceur), D-04 (modes B et C), service de premier plan pour l'enregistrement des trajets |

## P-03 — Identification de l'application téléphone

| | |
|---|---|
| Objectif | Connaître l'application Bluetooth du fabricant pour la lancer depuis le dock |
| Procédure | Réglages › Tests autoradio › Applications installées : repérer l'application téléphone (souvent « BT », « Bluetooth », « Phone »), noter son paquet, l'ouvrir avec « Ouvrir ». |
| Réussite | Le raccourci ouvre l'écran téléphone du fabricant |
| Décide | D-05, raccourci Téléphone du dock |

## P-04 — Appels et mains libres avec Polo OS au premier plan

| | |
|---|---|
| Objectif | Vérifier que les fonctions natives d'appel ne sont pas gênées |
| Procédure | Téléphone appairé à l'autoradio, Polo OS au premier plan : 1. appel entrant (décrocher, raccrocher) ; 2. appel entrant refusé ; 3. appel sortant depuis l'application du fabricant ; 4. appel pendant que Waze guide. Noter où l'appel s'affiche et comment on revient à la navigation. |
| Mesures | Affichage de l'appel, qualité du micro et du haut-parleur (subjective), écran affiché à la fin de l'appel |
| Réussite | Aucune différence avec l'usage sans Polo OS |
| Décide | D-05 ; confirme qu'aucun écran d'appel Polo OS n'est nécessaire |

## P-05 — Audio : musique, guidage, appels

| | |
|---|---|
| Objectif | Vérifier la coexistence des sources sans intervention de Polo OS |
| Procédure | Musique en lecture, guidage Waze actif, Polo OS au premier plan : écouter l'atténuation de la musique pendant une annonce Waze, puis pendant un appel. Répéter avec Polo OS en arrière-plan. |
| Réussite | Comportement identique avec ou sans Polo OS (Polo OS n'émet aucun son) |
| Décide | D-06 |

## P-06 — GPS de l'autoradio

| | |
|---|---|
| Objectif | Savoir si l'autoradio fournit une position exploitable **avant tout achat** |
| Procédure | 1. Fiche de l'appareil : GPS déclaré ? 2. Réglages › Sources : localisation « Appareil », autoriser la permission. 3. À l'extérieur, véhicule à l'arrêt, noter le délai de première position et la précision affichée. 4. En roulant (passager), vérifier la vitesse GPS en Conduite et l'enregistrement d'un trajet court. |
| Mesures | Délai de première position (à froid, à chaud), précision, fréquence de mise à jour, comportement en tunnel |
| Réussite | Première position < 60 s à froid, précision ≤ 15 m en ciel dégagé |
| Décide | Source GPS par défaut ; aucun module GPS externe si réussi |

## P-07 — OBD (lecture seule)

| | |
|---|---|
| Objectif | Établir la liaison et le protocole du calculateur du 1.2 |
| Prérequis | Adaptateur ELM327 disponible. **Aucun achat sans validation** : comparatif dans `docs/hardware/OBD_STUDY.md`. |
| Procédure | Contact mis, moteur arrêté puis tournant : connexion, détection automatique, puis protocole forcé (`ATSP3`, `ATSP4`, `ATSP5`) si besoin ; lecture des PID supportés et des codes défaut (mode 03). |
| Mesures | Protocole réel, PID supportés, fréquence de lecture, erreurs |
| Réussite | Régime et liquide de refroidissement affichés et cohérents avec le combiné |
| Décide | Hypothèse ligne K levée ; liste des valeurs affichées |

## P-08 — Performances sur l'autoradio

| | |
|---|---|
| Objectif | Mesurer, au lieu de supposer, la fluidité de l'interface Copper |
| Procédure | 1. Fiche de l'appareil : relever la version de la WebView et la résolution. 2. Débogage USB (si l'autoradio le permet, sans modification système) et `chrome://inspect` depuis un ordinateur : profil de la séquence de démarrage et d'un changement d'écran. 3. `adb shell dumpsys meminfo fr.poloos.app`. 4. Lecture d'une vidéo H.264 de test de 1024×600 (pour la V2 du démarrage). |
| Mesures | Images manquées, durée du démarrage jusqu'à l'Accueil interactif, réponse au toucher, mémoire, lecture vidéo |
| Réussite | Seuils de `ANIMATION_GUIDELINES.md` §8 et D-01 |
| Décide | D-01 (Capacitor conservé ou non), variante du démarrage (tracé ou fondu), V2 vidéo |

## P-09 — Source possible des états des ouvrants (sans matériel)

| | |
|---|---|
| Objectif | Savoir si une information d'ouvrants existe déjà, **sans acheter ni brancher quoi que ce soit** |
| Procédure | 1. Ouvrir une porte, puis le hayon, contact mis : l'autoradio affiche-t-il quelque chose ? 2. Chercher dans les réglages du fabricant un menu « boîtier CAN », « Canbus », « protocole véhicule ». 3. Noter la marque et le modèle du boîtier s'il est visible derrière l'autoradio (photo), **sans débrancher**. |
| Réussite | Constat écrit : information disponible ou non, par quel chemin |
| Décide | D-07 : source mesurée possible ou « Indisponible » conservé. Toute piste matérielle sera proposée séparément, avec ses risques, et soumise à validation. |

---

## Ordre conseillé

1. P-08 (fiche de l'appareil) et P-06 : tests rapides, sans véhicule en mouvement.
2. P-01, P-03 puis P-02 : intégration Waze et téléphone.
3. P-04, P-05 : appels et audio.
4. P-09 : constat sans matériel.
5. P-07 : seulement si un adaptateur est déjà disponible ou après validation d'un achat.
