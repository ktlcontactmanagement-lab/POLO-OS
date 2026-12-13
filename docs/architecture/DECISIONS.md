# Décisions d'architecture (ADR)

Format court : contexte, décision, conséquences. Une décision remplacée n'est pas effacée : elle est marquée « remplacée par ADR-xxx ».

---

## ADR-001 — Application web TypeScript + Preact + Vite

**Statut** : acceptée (décembre 2026).

**Contexte** — Le matériel final n'est pas fixé (autoradio Android seul, ou autoradio + calculateur Linux). Aucun autoradio n'est disponible pour tester pendant le développement. L'autoradio annonce 1 Go de RAM.

**Décision** — Interface et logique en TypeScript strict ; rendu avec Preact (~4 Ko compressés, API proche de React) ; build Vite. Pas de framework CSS : variables CSS générées depuis des jetons TypeScript.

**Conséquences** — Un seul code pour Android, PC et Linux ; tests rapides dans Node et Chromium ; bundle initial ~46 Ko compressés. En contrepartie, les accès matériels natifs (Bluetooth SPP, USB série sur Android) demandent un greffon natif à écrire (phase matérielle).

## ADR-002 — Coque Android Capacitor 8

**Statut** : acceptée.

**Contexte** — Il faut un APK installable sur l'autoradio. Capacitor 9 (dernière version) exige Node ≥ 24 et le SDK Android 37, et ne s'installe qu'à partir d'Android 8.

**Décision** — Capacitor **8** : fonctionne avec Node 22 (LTS courante), compile avec le SDK 36, `minSdk 24` (Android 7). Greffon `@capacitor/filesystem` pour l'export des trajets dans `Documents/PoloOS/`.

**Conséquences** — Compatible avec un autoradio dont la version réelle d'Android serait plus ancienne qu'annoncé. Montée vers Capacitor 9 possible plus tard sans changer le code applicatif.

## ADR-003 — Provenance obligatoire, aucun mélange simulé/mesuré

**Statut** : acceptée.

**Décision** — Toute valeur porte `provenance` (`measured`, `simulated`, `estimated`), une source et un horodatage. Un trajet est mesuré **ou** simulé : si la source change en cours de trajet, le trajet est clos (`endReason: 'source-changed'`). Un trajet n'est repris après redémarrage que si la **même** source est active. La couleur violette et le badge « SIM » sont réservés au simulé ; une bannière permanente signale toute simulation active.

**Conséquences** — Impossible d'afficher ou d'exporter une simulation comme une mesure. Les exports JSON et GPX portent la provenance (`[SIMULATION]` dans le nom des traces GPX).

## ADR-004 — WebView minimale : Chromium 87

**Statut** : acceptée, à confirmer sur l'autoradio.

**Contexte** — La WebView système d'un autoradio peut être ancienne et non mise à jour.

**Décision** — Cible de build `es2020` / `chrome87`. La sonde de diagnostic lit la version de la WebView et signale une version inférieure.

**Conséquences** — Si la WebView réelle est plus ancienne, deux voies : mettre à jour « Android System WebView » (si le Play Store ou un APK officiel est utilisable sur l'autoradio), ou abaisser la cible de build (coût : polyfills, tests supplémentaires).

## ADR-005 — OBD en lecture seule par liste blanche

**Statut** : acceptée.

**Décision** — Seules les commandes AT d'initialisation et de lecture, et les modes OBD 01 (données courantes), 03 (défauts mémorisés), 07 (défauts en attente) et 09 (informations, si besoin) sont autorisés. Le mode 04 (effacement des défauts) et toute écriture sont refusés **avant** d'atteindre l'adaptateur (`ObdReadOnlyViolation`). Pas de commandes constructeur (KWP-1281, UDS, codage, adaptation).

**Conséquences** — Polo OS ne peut ni effacer un défaut, ni modifier un calculateur. L'effacement éventuel des défauts reste l'affaire d'un outil de diagnostic dédié, utilisé en connaissance de cause.

## ADR-006 — Polo OS n'est pas le lanceur de l'autoradio

**Statut** : acceptée.

**Contexte** — Remplacer le lanceur (catégorie HOME) peut masquer des fonctions du constructeur de l'autoradio, et la caméra de recul ne doit jamais être compromise.

**Décision** — L'APK est une application ordinaire (catégorie LAUNCHER uniquement). Aucune modification système, aucun accès root, aucun flashage. Le passage éventuel en lanceur sera une décision ultérieure, réversible, testée d'abord marche arrière engagée.

**Conséquences** — L'utilisateur lance Polo OS comme une application, ou via l'éventuelle option de lancement automatique de l'autoradio.

**Révision proposée (13/12/2026, non acceptée)** — `docs/design/ARCHITECTURE_DECISIONS.md` D-03 : option « écran d'accueil » désactivée par défaut, activée depuis les réglages par un `activity-alias` réversible, après le test P-02 (caméra de recul comprise) et la validation de l'utilisateur. Tant que ce n'est pas validé, la présente décision s'applique.

## ADR-007 — Stockage local IndexedDB, migrations additives uniquement

**Statut** : acceptée.

**Décision** — Base `polo-os-data` : magasins `trips` et `trackPoints` (clé `[tripId, seq]`, ajout idempotent). Toute évolution incrémente la version et ajoute une étape de migration **sans supprimer ni réécrire** de données. Réglages séparés des données (clé `polo-os.settings.v1`). Persistance demandée au navigateur (`navigator.storage.persist`). Sauvegarde Android désactivée (`allowBackup=false`) : les trajets ne quittent l'appareil que par un export explicite.

**Conséquences** — Pas de perte de données lors des mises à jour ; en cas d'échec d'ouverture de la base, l'application fonctionne en mémoire et l'affiche.

## ADR-008 — Jetons de design en TypeScript, source unique

**Statut** : acceptée.

**Décision** — Couleurs, typographie, espacements, rayons, tailles tactiles et durées d'animation sont définis dans `src/ui/theme/tokens.ts` et injectés en variables CSS `--p-*`. Les contrastes sont vérifiés par des tests automatiques.

**Conséquences** — Palette, police et logo restent **provisoires** et modifiables en un seul endroit après la phase de références (`docs/design/REFERENCE_BRIEF.md`).

## ADR-009 — Aucune dépendance réseau ni serveur

**Statut** : acceptée.

**Décision** — L'application ne fait aucune requête réseau (CSP `connect-src 'self'`). Aucune intégration KTL OS, Clockify, facturation ou donnée professionnelle. Aucun secret d'API dans le code.

**Conséquences** — Fonctionne hors ligne en permanence. Toute synchronisation future fera l'objet d'une nouvelle ADR (authentification, chiffrement, consentement).

## ADR-010 — Option matérielle A d'abord

**Statut** : acceptée. Voir `docs/hardware/HARDWARE_PLAN.md`.

**Décision** — Valider l'application sur l'autoradio existant avec un adaptateur OBD USB avant d'envisager un calculateur supplémentaire (option D), qui ne sera ajouté que pour un besoin mesuré que l'autoradio ne peut pas couvrir.

## ADR-011 — Greffon natif de preuve de concept `AppLauncher`

**Statut** : acceptée (version 0.2.0).

**Contexte** — Les décisions D-02 à D-04 et D-01 (`docs/design/ARCHITECTURE_DECISIONS.md`) dépendent de tests sur l'autoradio. Il faut pouvoir les mener sans ordinateur ni `adb`.

**Décision** — Un greffon Capacitor en Java (`AppLauncherPlugin`) expose quatre fonctions : fiche de l'appareil, présence d'un paquet, liste des applications lançables, lancement d'une application. Le manifeste déclare un bloc `<queries>` limité à Waze et aux activités de lanceur. Aucune permission ajoutée, aucun réglage système modifié, rien d'enregistré ni envoyé. L'interface est une section des Réglages, « Tests autoradio ».

**Conséquences** — Code natif compilé et vérifié dans l'APK, mais **jamais exécuté sur l'autoradio** à la date de cette décision. Les fonctions servent ensuite de base au raccourci Waze du dock (D-02).

