# 00 — Audit technique initial

*Date : décembre 2026. Rédigé au démarrage du projet, complété au fil du développement.*

## 1. État du dépôt au départ

| Élément | Constat |
|---|---|
| Dépôt `POLO-OS` | Vide : aucun commit, aucune branche distante, aucun fichier. |
| Code existant à préserver | Aucun. |
| Données existantes | Aucune. Aucune base, aucun historique. |
| Conséquence | Démarrage de zéro : pas de migration, pas de risque de régression sur un existant. |

## 2. Environnement de développement disponible

### Environnement de cette session (conteneur Linux, sans accès au véhicule)

| Outil | Version constatée | Usage |
|---|---|---|
| Node.js | 22.23 | Build, tests unitaires |
| Java (OpenJDK) | 21.0.13 | Build Android (Gradle) |
| Chromium + Playwright | Playwright 1.63.0 | Tests de bout en bout, captures d'écran |
| SDK Android | platform 36, build-tools 36.0.0 (installés pendant la session) | APK de debug |
| Docker | 29.9 | Image de vérification reproductible |
| Autoradio, adaptateur OBD, véhicule | **Non disponibles** | Tout ce qui en dépend est simulé ou à vérifier (voir `VEHICLE_CHECKLIST.md`) |

### Environnement de l'utilisateur (déclaré, non inspecté)

PC Windows, Docker, WSL2 Ubuntu, outils d'IA, un VPS (non requis par Polo OS).

## 3. Cible matérielle : ce qui est connu, supposé, inconnu

| Sujet | Statut | Commentaire |
|---|---|---|
| Véhicule | **Connu** | Volkswagen Polo 9N, 2003, 1.2 essence. |
| Autoradio | **Supposé** | Probablement Junsun V1 C (« V1 AI Voice Wireless CarPlay »), 1 Go RAM / 32 Go annoncés. Les fiches publiques des Junsun V1 varient (Android 12 à 14 selon les annonces, processeur non précisé) : rien n'est confirmé tant que l'appareil n'a pas été identifié (manuels tiers : [V1 AI Voice Wireless CarPlay](https://manuals.plus/ae/1005006158116325), [V1 Series](https://manuals.plus/ae/1005006887979800), [V1/V1 Pro](https://manuals.plus/ae/1005006808712339) ; voir `SOURCES.md`). |
| Version d'Android / WebView | **Inconnue** | Déterminante pour la compatibilité : Polo OS exige une WebView Chromium ≥ 87 (ADR-004). L'écran *Diagnostic › Système* l'affiche. |
| Résolution d'écran | **Inconnue** | Hypothèse de travail 1024×600 ; l'interface est aussi testée en 1280×720. |
| GPS de l'autoradio | **Inconnu** | Beaucoup d'autoradios Android ont un récepteur GPS intégré, mais ce n'est pas confirmé ici. Le brief indique « pas encore de GPS externe ». |
| Protocole OBD du véhicule | **Non confirmé** | La Polo 9N 2003 essence est généralement donnée sur ligne K : ISO 9141-2 ou KWP2000 (ISO 14230) selon le calculateur. Sources en `hardware/OBD_STUDY.md`. |
| Caméra de recul | **Connue, fonctionnelle** | À préserver absolument. Son déclenchement dépend de l'autoradio (fil marche arrière / MCU), pas de Polo OS. |
| Adaptateur OBD | **Aucun à ce jour** | Choix recommandé en `hardware/OBD_STUDY.md`. |

## 4. Contraintes structurantes retenues

1. **Autonomie** : aucune dépendance à KTL OS, à Internet ou à un serveur pour l'essentiel. Aucune intégration Clockify, factures, clients ou rentabilité.
2. **Sécurité** : aucune commande physique du véhicule, OBD en lecture seule, aucun flashage sans identification ni procédure de récupération.
3. **Vérité des données** : mesuré, simulé et estimé ne sont jamais mélangés ni confondus à l'affichage.
4. **Direction artistique A — OEM Premium** : sobriété, lisibilité, grandes cibles tactiles.
5. **Développement non bloqué par le matériel** : tout est testable sans autoradio, sans OBD, sans GPS.

## 5. Risques identifiés

| Risque | Gravité | Mesure prise |
|---|---|---|
| WebView de l'autoradio trop ancienne | Élevée | Cible de build `chrome87`, version affichée dans le diagnostic, APK testable tôt. |
| Pile Bluetooth de l'autoradio incompatible avec les adaptateurs OBD (fréquent sur ces autoradios) | Moyenne | Adaptateur USB recommandé ; transport abstrait (`SerialLink`). |
| Protocole ligne K lent et capricieux (init 5 bauds, ~10 trames/s) | Moyenne | Interrogation par priorité, délais adaptés, reconnexion avec temporisation. |
| Perte de la caméra de recul ou du lanceur d'origine | Élevée | Polo OS reste une application ordinaire : pas de lanceur HOME, pas de flashage, pas de modification système (ADR-006). |
| Données de localisation exposées | Moyenne | Stockage local uniquement, aucune transmission, sauvegarde Android désactivée, suppression et export à la demande. |
| Coupure d'alimentation brutale (contact coupé) | Moyenne | Écritures par lots + vidage à la mise en arrière-plan ; reprise ou clôture propre du trajet au redémarrage. |
| Simulation prise pour une mesure | Élevée | Provenance portée par chaque donnée, badges « SIM », bannière, couleur violette réservée. |

## 6. Comparaison des architectures logicielles envisagées

| Option | Pour | Contre | Verdict |
|---|---|---|---|
| **Application web (TypeScript) dans une coque Android (Capacitor)** | Une seule base de code pour l'autoradio, un PC de bureau et un futur calculateur Linux ; tests rapides sans matériel ; interface riche et maîtrisée. | Dépend de la WebView de l'autoradio ; les accès matériels natifs (Bluetooth SPP, USB série) demandent un petit greffon natif. | **Retenue** (ADR-001, ADR-002) |
| Application Android native (Kotlin + Jetpack Compose) | Accès matériel direct, performances. | Code non réutilisable sur une option Linux ; boucle de test plus lourde ; aucun appareil Android disponible pour tester ici. | Écartée pour le MVP ; reste possible pour un module natif ciblé. |
| Flutter | Rendu homogène, performant. | Moteur plus lourd pour 1 Go de RAM ; écosystème OBD/Linux embarqué moins direct ; testabilité navigateur moindre. | Écartée |
| Qt/QML sur calculateur Linux | Référence de l'embarqué automobile. | Suppose l'option matérielle C/D dès le départ ; inutilisable sur l'autoradio Android. | Possible plus tard pour l'option C/D |

La comparaison des options **matérielles** (A à D) se trouve dans `hardware/HARDWARE_PLAN.md`.
