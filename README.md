# Polo OS

Système embarqué personnel pour une **Volkswagen Polo 9N (2003, 1.2 essence)**, conçu pour tourner sur l'autoradio Android existant. Local, hors ligne, modulaire, en lecture seule côté véhicule. Direction artistique **OEM Premium**.

> Projet autonome : aucune dépendance à un serveur, à Internet ou à un autre logiciel. Aucune commande physique du véhicule.

![Accueil en mode démonstration](docs/screenshots/accueil-demo.png)

*Capture réelle de l'application en 1024 × 600, **mode démonstration** : les données affichées sont simulées et signalées comme telles (badges « SIM », bannière « SIMULATION »).*

## Ce que fait la version 0.1.0

| Écran | Contenu |
|---|---|
| **Démarrage** | Logo provisoire, progression réelle des étapes, interruptible d'un toucher, désactivable. |
| **Accueil** | Heure et date, état de chaque source (localisation, OBD, stockage, réseau), trajet, vitesse, véhicule, accès rapides navigation et diagnostic. |
| **Conduite** | Vitesse GPS et vitesse calculateur séparées et étiquetées, trajet en cours, position, paramètres moteur, alertes techniques. |
| **Trajets** | Historique local, détail avec tracé, distance mesurée / estimée, export JSON et GPX, import sans doublon, suppression confirmée. |
| **Diagnostic** | Liaison OBD-II (protocole, PID pris en charge), codes défaut en lecture seule, informations système, journal. |
| **Réglages** | Thème, taille, animations, sources, enregistrement des trajets, confidentialité, seuils d'alerte. |

Règles tenues partout : **aucune valeur affichée sans source**, simulé et mesuré jamais mélangés, cibles tactiles ≥ 64 px.

## Démarrage rapide

```bash
npm ci
npm run dev            # http://localhost:5173/  (ajouter ?demo=1 pour la démonstration)
npm run verify         # typecheck + tests unitaires + build + tests de bout en bout
```

APK Android de debug : `docker build --target apk --output type=local,dest=out .` — détails dans [docs/INSTALL.md](docs/INSTALL.md).

## Documentation

| Document | Contenu |
|---|---|
| [docs/00_AUDIT.md](docs/00_AUDIT.md) | Audit initial, inconnues, risques, comparaison des architectures logicielles |
| [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) | Modules, flux de données, séquence de démarrage |
| [docs/architecture/DECISIONS.md](docs/architecture/DECISIONS.md) | Décisions d'architecture (ADR-001 à 010) |
| [docs/hardware/HARDWARE_PLAN.md](docs/hardware/HARDWARE_PLAN.md) | Options matérielles A à D, recommandation, coûts indicatifs |
| [docs/hardware/OBD_STUDY.md](docs/hardware/OBD_STUDY.md) | OBD-II sur ligne K, choix de l'adaptateur, procédure d'essai |
| [docs/hardware/GPS_STUDY.md](docs/hardware/GPS_STUDY.md) | Options de localisation, règles de qualité |
| [docs/hardware/HEAD_UNIT_VERIFICATION.md](docs/hardware/HEAD_UNIT_VERIFICATION.md) | Identification non destructive de l'autoradio, essais caméra |
| [docs/VEHICLE_CHECKLIST.md](docs/VEHICLE_CHECKLIST.md) | Tout ce qui reste à vérifier sur la voiture |
| [docs/design/REFERENCE_BRIEF.md](docs/design/REFERENCE_BRIEF.md) | Brief de recherche de références OEM Premium |
| [docs/design/DESIGN_SYSTEM.md](docs/design/DESIGN_SYSTEM.md) | Design system initial (provisoire) |
| [docs/data/DATA_FORMATS.md](docs/data/DATA_FORMATS.md) | Formats des trajets, export, import, stockage |
| [docs/SECURITY_PRIVACY.md](docs/SECURITY_PRIVACY.md) | Sécurité du véhicule, confidentialité |
| [docs/INSTALL.md](docs/INSTALL.md) | Installation, build, installation sur l'autoradio |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) | Résultats réels des tests |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Prochaines étapes |
| [docs/SOURCES.md](docs/SOURCES.md) | Sources consultées |

## Pile technique

TypeScript strict · Preact · Vite · Capacitor 8 (Android) · IndexedDB · Vitest · Playwright.

## Structure

```
src/core/        noyau : composition, réglages, journal, store, événements
src/modules/     location, obd, vehicle, trips, storage, hardware, connectivity, diagnostics, simulation
src/platform/    adaptateur de plateforme (navigateur, Android)
src/ui/          écrans, composants, jetons de design
tests/  e2e/     tests unitaires/intégration et de bout en bout
android/         coque Capacitor
docs/            documentation
```
