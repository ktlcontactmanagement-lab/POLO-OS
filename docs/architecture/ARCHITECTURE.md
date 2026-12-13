# Architecture de Polo OS

## 1. Vue d'ensemble

Polo OS est une **application web embarquée** (TypeScript, Preact) exécutée :

- sur l'autoradio Android, dans une coque **Capacitor** (APK) — option matérielle A ;
- sur un PC de bureau dans Chrome ou Edge (développement, essais avec un adaptateur OBD USB via Web Serial) ;
- plus tard, si nécessaire, en mode kiosque Chromium sur un calculateur Linux — options C ou D.

Le même code tourne partout. Tout ce qui dépend de l'environnement passe par un **adaptateur de plateforme** (`src/platform/platform.ts`).

```mermaid
flowchart TB
  subgraph UI["Interface (src/ui)"]
    Boot[Démarrage] --- Home[Accueil] --- Dash[Conduite] --- Trips[Trajets] --- Diag[Diagnostic] --- Settings[Réglages]
  end
  subgraph Core["Cœur (src/core)"]
    Kernel[PoloKernel<br/>composition + cycle de vie]
    SettingsSvc[Réglages versionnés]
    Logger[Journal]
    Store[Store / EventBus]
  end
  subgraph Modules["Modules (src/modules)"]
    Loc[location<br/>GPS appareil, NMEA, simulé]
    Obd[obd<br/>ELM327 lecture seule]
    Veh[vehicle<br/>instantané + alertes]
    TripRec[trips<br/>enregistreur, export]
    Stor[storage<br/>IndexedDB, clé-valeur]
    Conn[connectivity]
    Probe[diagnostics<br/>sonde d'environnement]
    HW[hardware<br/>SerialLink]
    Sim[simulation<br/>cycle de conduite]
  end
  Platform[Adaptateur de plateforme<br/>navigateur / Android / Linux]

  UI -->|useStore, actions| Kernel
  Kernel --> SettingsSvc & Logger
  Kernel --> Loc & Obd & Veh & TripRec & Conn
  TripRec --> Stor
  Obd --> HW
  Loc --> HW
  Loc -.simulé.-> Sim
  Obd -.simulé.-> Sim
  Kernel --> Platform
  Platform --> Loc & Obd
```

## 2. Principes

| Principe | Mise en œuvre |
|---|---|
| Interfaces avant couplage | `LocationSource`, `SerialLink`, `TripRepository`, `KeyValueStore`, `Platform` sont des contrats ; chaque implémentation est interchangeable et testée seule. |
| Cœur testable sans matériel | `PoloKernel` reçoit sa plateforme, son stockage et son horloge en paramètres. Les tests l'exécutent sans autoradio, OBD ni GPS. |
| Provenance explicite | Chaque donnée porte `provenance: 'measured' \| 'simulated' \| 'estimated'` (`src/core/types.ts`). Un trajet est entièrement mesuré ou entièrement simulé, jamais un mélange. |
| Aucune donnée inventée | Sans source, l'interface affiche « – – » et la raison (« OBD désactivé », « aucune position »). Une valeur trop ancienne est marquée périmée. |
| Lecture seule côté véhicule | Liste blanche de commandes ELM327 ; toute autre commande lève `ObdReadOnlyViolation` avant d'atteindre l'adaptateur. |
| Local d'abord | Aucune requête réseau. La politique de sécurité du contenu (CSP) limite `connect-src` à `'self'`. |
| Dégradation contrôlée | Chaque module expose un état (`LinkStatus`). Une panne de stockage bascule en mémoire avec avertissement ; une perte OBD déclenche une reconnexion temporisée. |

## 3. Modules

| Module | Rôle | Fichiers principaux |
|---|---|---|
| **Core** | Composition des services, réglages versionnés (schéma 1, validés), journal circulaire, `Store` observable, bus d'événements typé, identifiants UUID v4. | `src/core/*` |
| **UI** | Écrans, composants, jetons de design, routage par ancre (`#/accueil`…). | `src/ui/*` |
| **Vehicle Data** | Instantané des signaux (vitesse GPS, vitesse calculateur, régime, température…) avec horodatage, source et provenance ; calcul des alertes techniques. | `src/modules/vehicle/*` |
| **OBD-II** | Client ELM327 (file de commandes sérialisée, détection du protocole, PID pris en charge, codes défaut modes 03/07), service d'interrogation par priorité, simulateur d'ELM327. | `src/modules/obd/*` |
| **Location** | Sources : géolocalisation de l'appareil, récepteur NMEA série, parcours simulé ; service avec chien de garde (position périmée après 15 s). | `src/modules/location/*` |
| **Trip History** | Enregistreur (filtres qualité, coupures, démarrage/arrêt automatiques, reprise après redémarrage), modèle `polo-os.trip/1`, export JSON/GPX, import sans écrasement. | `src/modules/trips/*` |
| **Local Storage** | IndexedDB `polo-os-data` (migrations additives uniquement), magasin clé-valeur pour les réglages. | `src/modules/storage/*` |
| **Hardware Adapters** | `SerialLink` (texte bidirectionnel), découpeur de trames, implémentation Web Serial. | `src/modules/hardware/*`, `src/platform/*` |
| **Connectivity** | État en ligne / hors ligne, informatif uniquement (« non requis »). | `src/modules/connectivity/*` |
| **Diagnostics** | Sonde d'environnement (Android, WebView, écran, mémoire, stockage, API disponibles), journal consultable. | `src/modules/diagnostics/*` |
| **Simulation** | Cycle de conduite périodique servant au GPS simulé et au calculateur simulé. | `src/modules/simulation/*` |

## 4. Flux de données

```mermaid
sequenceDiagram
  participant Src as Source de position
  participant LS as LocationService
  participant K as PoloKernel
  participant V as VehicleDataService
  participant R as TripRecorder
  participant DB as TripRepository (IndexedDB)
  Src->>LS: LocationFix (provenance, sourceId)
  LS->>LS: rejette doublons / valeurs invalides
  LS->>K: onFix
  K->>V: ingestFix (vitesse GPS, vitesse dérivée « estimée »)
  K->>R: handleFix
  R->>R: filtres (précision > 50 m, > 70 m/s, coupure > 30 s)
  R->>DB: lots de points (20 points ou 10 s)
  Note over R,DB: vidage forcé à la mise en arrière-plan (visibilitychange / pagehide)
```

OBD : `ObdService` → `Elm327Client` → `SerialLink`. Le service interroge les PID par priorité (régime et vitesse à chaque cycle, températures plus rarement, tension adaptateur tous les 20 cycles) et publie un `ObdState` ; le noyau relaie les valeurs vers `VehicleDataService`.

## 5. Séquence de démarrage

Polo OS distingue quatre étapes, dont **seule la troisième lui appartient** :

| # | Étape | Maîtrisée par | Ce que Polo OS peut faire |
|---|---|---|---|
| 1 | Mise sous tension (contact / ACC) | Véhicule + MCU de l'autoradio | Rien. |
| 2 | Démarrage d'Android | Autoradio | Rien. Certains autoradios proposent un lancement automatique d'application au démarrage : à vérifier (`HEAD_UNIT_VERIFICATION.md`). |
| 3 | Lancement de Polo OS | Polo OS | Écran de démarrage court (désactivable, interruptible d'un toucher), progression réelle : réglages → stockage → localisation → reprise de trajet → OBD. |
| 4 | Démarrage d'un calculateur annexe (options C/D) | Futur | Non concerné aujourd'hui. |

Aucune promesse n'est faite sur les étapes 1, 2 et 4.

## 6. Points d'intégration futurs (sans dépendance)

Polo OS ne dépend d'aucun service externe. Pour qu'une intégration reste possible plus tard **sans la développer maintenant** :

- identifiants stables (UUID v4) conservés à l'export ;
- formats versionnés et documentés (`docs/data/DATA_FORMATS.md`) ;
- interfaces de dépôt (`TripRepository`) derrière lesquelles une synchronisation pourrait s'ajouter ;
- aucune donnée professionnelle n'est modélisée.

## 7. Arborescence

```
src/
  core/            noyau, réglages, journal, store, événements
  modules/         modules métier (voir §3)
  platform/        adaptateur de plateforme
  ui/              écrans, composants, thème, styles
tests/             tests unitaires et d'intégration (Vitest)
e2e/               tests de bout en bout (Playwright)
android/           coque Capacitor (APK)
docs/              documentation
```
