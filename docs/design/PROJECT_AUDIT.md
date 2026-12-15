# Audit du projet — brief « Automotive Digital Experience »

*Audit réalisé le 13 décembre 2026, avant toute refonte de l'application. Il compare le dépôt existant (version 0.1.0, direction « OEM Premium ») au nouveau brief « Dynamic Premium / Copper Edition ».*

Ce document sépare trois catégories, à ne jamais confondre :

- **Vérifié** : constaté dans le dépôt ou par une exécution réelle (commande, test, build).
- **Hypothèse** : plausible, documenté, non vérifié sur le véhicule ou l'autoradio.
- **Inconnu** : aucune information exploitable ; à obtenir de l'utilisateur ou d'un test.

---

## 1. Synthèse

| Sujet | Constat |
|---|---|
| Base logicielle | **Saine et conservée.** Cœur modulaire, provenance des données, OBD lecture seule, trajets et stockage local fonctionnent et sont testés (104 tests unitaires, 19 tests de bout en bout). |
| Direction visuelle | **À remplacer.** L'interface actuelle (bleu acier, Roboto, rail latéral, badges « SIM » répétés) ne correspond plus au brief Copper. |
| Représentation de la Polo | **Absente** dans l'application ; créée dans la maquette (profil et vue de dessus vectoriels). |
| Intégration Android (Waze, téléphone, musique) | **Absente.** Aucune fonction de lancement d'applications externes. Doit passer par un greffon natif, à valider sur l'autoradio. |
| États des ouvrants | **Aucune source connue.** L'OBD-II standard ne les fournit pas ; affichage « Indisponible » par défaut. |
| Matériel | **Non identifié.** Aucun test n'a encore eu lieu sur l'autoradio ni dans le véhicule. L'APK n'a jamais été installé sur l'appareil cible. |

**Recommandation** : conserver l'architecture et le cœur, refaire la couche d'interface selon la maquette Copper une fois celle-ci validée, et mener les preuves de concept matérielles (`POC_PLAN.md`) **avant** de promettre l'intégration Waze, le retour automatique ou l'écran partagé.

---

## 2. État vérifié du dépôt

### 2.1 Historique

| Commit | Contenu |
|---|---|
| `a365f97` | Cœur modulaire, modules OBD / GPS / trajets, tests |
| `6876563` | Interface « OEM Premium », écrans MVP, tests de bout en bout |
| `ef16ecf` | Coque Android Capacitor 8, APK de debug |
| `92b0f8c` | Documentation, build Docker reproductible, rapport de tests |

### 2.2 Pile technique (vérifiée dans `package.json`, `capacitor.config.ts`, manifeste Android)

| Élément | Valeur |
|---|---|
| Langage, interface | TypeScript strict, Preact 10, Vite 8 |
| Coque native | Capacitor 8.7 (la 9 exige Node 24 et le SDK 37, écartée) |
| Android | `fr.poloos.app` 0.1.0 au moment de l'audit (0.2.0 depuis : ajout de l'outil de test, ADR-011), minSdk 24 (Android 7), targetSdk 36 |
| Stockage | IndexedDB, migrations additives uniquement (ADR-007) |
| Permissions | `INTERNET`, localisation approximative et précise, `WRITE_EXTERNAL_STORAGE` (≤ Android 9) |
| Lanceur | Catégorie LAUNCHER uniquement, **pas HOME** (ADR-006) |
| Sauvegarde Android | `allowBackup="false"` |
| Tests | Vitest (unitaires), Playwright 1.63 (bout en bout, 1024×600 et 1280×720) |
| Build | `npm run build`, APK via Gradle ou Docker multi-étapes |

### 2.3 Modules existants (`src/modules/`)

| Module | Rôle | État |
|---|---|---|
| `obd` | Client ELM327, décodage PID SAE J1979, codes défaut, simulateur | Testé contre le simulateur ; **mode 04 (effacement) refusé** par liste blanche |
| `location` | Sources GPS (navigateur, NMEA), géodésie, fusion | Testé ; position réelle jamais marquée simulée |
| `trips` | Enregistreur, dépôt, export/import JSON et GPX | Testé, y compris persistance et reprise |
| `vehicle` | Agrégation des données, alertes | Aucune alerte sans données fraîches |
| `storage` | IndexedDB, clé-valeur | Contrat identique mémoire / IndexedDB |
| `connectivity`, `diagnostics`, `hardware`, `simulation` | Liaisons, sonde système, lien série, cycle de conduite simulé | Testés |

### 2.4 Écrans existants (`src/ui/screens/`)

Démarrage, Accueil, Tableau de bord (conduite), Trajets, Diagnostic, Réglages. Captures réelles dans `docs/screenshots/`.

### 2.5 Ce qui n'a jamais été exécuté

- Installation de l'APK sur l'autoradio ; version réelle de la WebView.
- Connexion à un adaptateur OBD réel ; protocole réel du calculateur.
- Réception GPS de l'autoradio.
- Toute mesure de performance sur l'appareil cible.

---

## 3. Fonctionnalités à préserver

Toute refonte doit conserver, sans régression (tests existants à garder verts) :

1. **Provenance obligatoire** de chaque valeur (mesurée, simulée, estimée) et **jamais de mélange** simulé / mesuré (ADR-003).
2. **OBD en lecture seule** par liste blanche ; mode 04 refusé (ADR-005).
3. **Enregistrement de trajets** local : filtres qualité, reprise après redémarrage, export JSON et GPX, réimport sans doublon, suppression confirmée.
4. **Aucune dépendance réseau** pour les fonctions essentielles (ADR-009).
5. **Données locales** : pas de sauvegarde Android, pas de position publique, aucun secret dans le client.
6. **Raisons affichées** quand une donnée manque (« OBD non connecté », « Localisation refusée »), jamais de zéro trompeur.
7. **Réglages persistés** (thème, réduction des animations, simulateur).
8. **Cibles tactiles ≥ 64 px**, mesurées par les tests de bout en bout.
9. **Signature APK stable** (même clé de debug) pour mettre à jour sans perdre les données.

---

## 4. Écarts avec le nouveau brief

| Exigence du brief | Existant | Écart | Traitement proposé |
|---|---|---|---|
| Palette cuivre / graphite, bleu secondaire seulement | Accent bleu acier | Total | Nouveaux jetons (`DESIGN_SYSTEM.md`) |
| Police Inter ou équivalent | Pile système (Roboto) | Total | Inter variable embarquée, licence OFL 1.1 |
| Pas de badges d'état répétés | Badge « SIM » sur chaque tuile | Contraire au brief | Indicateur global unique dans la barre d'état (D-10) |
| Représentation fidèle d'une Polo 9N | Aucune | Total | Profil et vue de dessus vectoriels (maquette) ; rendu précalculé en V2 (D-08) |
| Démarrage cinématique 3–5 s | Démarrage sobre (logo) | Partiel | Animation vectorielle 3,6 s, interruptible (`ANIMATION_GUIDELINES.md`) |
| Accès Waze, Téléphone, Musique | Aucun | Total | Greffon natif de lancement d'applications (D-02) |
| Écran Véhicule (ouvrants, états) | Aucun | Total | Écran « Véhicule », source indisponible par défaut (D-07) |
| Écran Applications | Aucun | Total | Raccourcis configurables, pas un lanceur générique (D-12) |
| Écran partagé, retour rapide | Aucun | Total | À tester sur l'appareil (D-04) |
| Navigation | Rail latéral à 5 entrées | À revoir | Dock inférieur : écrans Polo OS et applications externes séparés (D-12) |
| Réglages : unités | Absent | Partiel | À ajouter à l'intégration |
| Cinq états de données | Mesuré / simulé / estimé, périmé | Proche | Vocabulaire unifié : frais, ancien, simulé, indisponible, erreur (D-10) |

---

## 5. Matériel : faits, hypothèses, inconnues

### 5.1 Véhicule

| Élément | Statut | Détail |
|---|---|---|
| Modèle | Donnée utilisateur | Volkswagen Polo 9N, 2003, 1.2 essence |
| Dimensions | **Vérifié (sources publiées)** | Longueur 3 897 mm, largeur 1 650 mm, hauteur 1 465 mm, empattement 2 460 mm (`docs/SOURCES.md`) |
| Nombre de portes | Donnée utilisateur (15/12/2026) | **3 portes**. La vue de dessus de la maquette est passée en 3 portes |
| Teinte | Donnée utilisateur (15/12/2026) | **Noire**. Finition (unie, métallisée ou nacrée) et code peinture à confirmer (étiquette de données du véhicule) |
| Version du moteur 1.2 (55 ou 64 ch) | **Inconnu** | Aucune puissance n'est affichée tant qu'elle n'est pas confirmée |
| Prise OBD et protocole | **Hypothèse** | Ligne K probable (ISO 9141-2 ou KWP2000) ; détection automatique prévue (`hardware/OBD_STUDY.md`) |
| États des portes et du hayon | **Non accessible à ce jour** | Voir §5.3 |

### 5.2 Autoradio

| Élément | Statut |
|---|---|
| Modèle | **Hypothèse** : Junsun V1 C, 1 Go / 32 Go (donnée utilisateur, non confirmée sur l'appareil) |
| Version d'Android, WebView, résolution, processeur | **Inconnu** — les sources publiques se contredisent (`docs/SOURCES.md`) |
| Récepteur GPS intégré | **Inconnu** (fréquent sur ce type d'appareil, à vérifier) |
| Application téléphone Bluetooth | **Inconnu** — généralement une application du fabricant, nom de paquet à relever |
| Écran partagé, image dans l'image | **Inconnu** — dépend de l'interface du fabricant |
| Boîtier CAN (décodeur) | **Inconnu** — s'il existe, l'autoradio affiche peut-être déjà portes ouvertes ou température extérieure |
| Commandes au volant | **Inconnu** |
| Waze installé, nom de paquet | **Hypothèse** : `com.waze` (paquet public de Waze, à confirmer sur l'appareil) |

La procédure d'identification existe déjà : `docs/hardware/HEAD_UNIT_VERIFICATION.md`.

### 5.3 Recherche sur l'accès aux états des ouvrants

| Piste | Résultat |
|---|---|
| OBD-II standard (SAE J1979) | Les modes 01, 03, 07 et 09 ne contiennent pas l'état des portes ni du hayon. |
| Calculateurs de la Polo 9N | Le wiki Ross-Tech liste notamment 09 Électronique centrale et 46 Système confort. Les pages consultées ne publient que du codage (par exemple « 4 portes », « lève-vitres ») et **aucun bloc de mesure d'état des portes**. Ces calculateurs utilisent des protocoles constructeur (KWP-1281 / KWP2000), hors OBD-II générique ; un ELM327 ne parle pas KWP-1281. |
| Boîtier CAN de l'autoradio | Piste la plus simple **si** l'autoradio en possède un : il faut d'abord vérifier si l'autoradio affiche déjà une porte ouverte. Ce boîtier décode le bus du véhicule pour l'autoradio ; Polo OS n'y aurait pas forcément accès (interface du fabricant). |
| Contacteurs de porte | Possible techniquement, mais c'est un raccordement électrique : **exclu sans validation explicite**. |

**Conclusion** : aucune source d'état des ouvrants n'est établie. L'écran Véhicule affiche « Indisponible » et explique pourquoi. **Aucun achat ni raccordement n'est recommandé** tant que les vérifications sans matériel (affichage de l'autoradio, menus du fabricant) n'ont pas été faites.

---

## 6. Recherches effectuées pendant cet audit

| Recherche | Résultat | Où c'est consigné |
|---|---|---|
| Dimensions de la Polo 9N | Valeurs concordantes sur plusieurs sources | `docs/SOURCES.md` |
| Calculateurs de la Polo 9N (Ross-Tech) | Liste des adresses ; pas d'état des portes publié | §5.3, `docs/SOURCES.md` |
| Référence Dribbble « HMI conceptual design » | Page **non lisible automatiquement** (réponse vide) ; étudiée à partir d'une **capture fournie par l'utilisateur** | `REFERENCE_BRIEF.md`, fiche dans `references/home/` |

Aucune autre référence visuelle n'a été consultée ; aucune n'est citée sans l'avoir été.

---

## 7. Risques

| Risque | Effet | Mesure |
|---|---|---|
| WebView trop ancienne ou lente sur l'autoradio | Animations saccadées, démarrage lent | Sonde système existante ; mesures du `POC_PLAN.md` avant d'engager la refonte complète (D-01) |
| Restrictions Android sur le retour au premier plan (Android 10 et plus) | Polo OS ne peut pas revenir seul après un appel ou une navigation | Retour par l'utilisateur (dock, bouton d'accueil de l'autoradio) ; option lanceur à tester (D-03) |
| Interface du fabricant qui bloque l'écran partagé | Mode C impossible | Modes A et B suffisent au produit ; mode C optionnel |
| Application téléphone propriétaire | Pas d'intégration fine des appels | Lancer l'application native, ne pas recréer d'écran d'appel (D-05) |
| Confusion simulé / réel | Fausse information au conducteur | Indicateur global, provenance par valeur, tests existants |
| Droits sur un modèle 3D de Polo | Rendu cinématique impossible sans licence | Version vectorielle d'abord ; modèle 3D seulement sous licence vérifiée (D-08) |

---

## 8. Questions ouvertes (à valider par l'utilisateur)

1. ~~La Polo est-elle en 3 ou 5 portes ? Quelle est sa teinte ?~~ **Répondu le 15/12/2026 : 3 portes, noire.** Reste à confirmer la finition du noir (code peinture).
2. Quel est le **modèle exact** de l'autoradio (étiquette, menu « À propos »), la **version d'Android** et la **résolution** ?
3. L'autoradio affiche-t-il déjà une **porte ouverte** ou la **température extérieure** (signe d'un boîtier CAN) ?
4. Quel est le **nom de l'application téléphone** de l'autoradio ? Waze est-il installé ?
5. L'autoradio propose-t-il **l'écran partagé** ou des **fenêtres flottantes** dans ses menus ?
6. Existe-t-il des **commandes au volant** reliées à l'autoradio ?
7. **CarPlay / Android Auto** : sans fil, filaire, ou absent ?
8. ~~Validez-vous la direction de démarrage ?~~ **Répondu le 15/12/2026 : l'intégration du rendu précalculé (vidéo de démarrage, image fixe de l'Accueil) est validée ; le modèle 3D est à refaire à partir de photos de la Polo de l'utilisateur** (`docs/design/3d/README.md`).
9. Acceptez-vous un **test réversible du mode lanceur** (« une seule fois », sans le rendre permanent) ?

Aucune de ces réponses ne bloque le travail logiciel : la maquette et l'architecture fonctionnent avec des valeurs par défaut prudentes.
