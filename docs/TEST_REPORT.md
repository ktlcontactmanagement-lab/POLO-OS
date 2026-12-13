# Rapport de tests

## Version 0.2.0 — 13 décembre 2026 (direction Copper, outil de test autoradio)

*Mêmes conditions que ci-dessous : conteneur Linux, aucun autoradio, adaptateur ni véhicule.*

| Vérification | Commande | Résultat |
|---|---|---|
| Typage TypeScript strict (application, tests, maquette) | `npm run typecheck` | ✅ aucune erreur |
| Tests unitaires | `npm test` | ✅ **108 / 108** (9 fichiers ; +4 pour le greffon `AppLauncher` : indisponible hors Android, validation des noms de paquet, chronomètre de retour) |
| Tests de bout en bout | `npm run test:e2e` | ✅ **19 réussis**, 1 ignoré volontairement. Ajout : la section « Tests autoradio » s'affiche, indique « non vérifiable ici » hors Android, bouton de lancement désactivé, cibles ≥ 64 px |
| Build de l'application | `npm run build` | ✅ ; **aucun code de la maquette** dans `dist/` (recherche de `PoloSide`, `Copper Edition`, `mockup` : aucun résultat) |
| Build de la maquette | `npm run mockup:build` | ✅ JS 61,5 Ko (21,4 Ko gzip), CSS 26,2 Ko, police Inter (sous-ensembles woff2) |
| Maquette : 13 vues capturées (2 scénarios, démarrage figé, planche de jetons) | script Playwright | ✅ aucune erreur ni avertissement console ; captures dans `design/mockups/` |
| Maquette : interactions | script Playwright | ✅ lancement simulé de Waze (message), bascule de scénario (URL mise à jour), fin du démarrage (voile retiré après 3,6 s) |
| APK de debug 0.2.0 | `cap sync` + `./gradlew assembleDebug` | ✅ APK 4,3 Mo, `fr.poloos.app` 0.2.0 (code 2) |
| Signature | `apksigner verify --print-certs` | ✅ même certificat que la 0.1.0 (SHA-256 `637713dd…2aba`) : mise à jour sans perte de données |
| Permissions | `aapt2 dump badging` | ✅ **identiques à la 0.1.0** : `INTERNET`, localisation approximative et précise, `WRITE_EXTERNAL_STORAGE` (≤ Android 9), plus deux entrées ajoutées par les bibliothèques et déjà présentes en 0.1.0 (`READ_EXTERNAL_STORAGE` implicite ≤ Android 9, permission interne `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`) |
| Manifeste | `aapt2 dump xmltree` | ✅ bloc `<queries>` : paquet `com.waze`, intention MAIN/LAUNCHER |
| Greffon natif | Recherche dans le `classes.dex` | ✅ `fr.poloos.app.AppLauncherPlugin` présent |

**Non testé** : le greffon `AppLauncher` n'a **jamais été exécuté** (ni autoradio, ni émulateur dans cet environnement). La fluidité de la maquette n'a été observée que sur un processeur de bureau : elle ne préjuge pas des performances de l'autoradio (P-08).

---

## Version 0.1.0

*Exécutions réelles du 13 décembre 2026, dans un conteneur Linux (4 cœurs) : Node 22.23.5, Chromium piloté par Playwright 1.63.0, OpenJDK 21.0.13, SDK Android 36. Aucun autoradio, adaptateur OBD ni véhicule n'était disponible.*

### 1. Synthèse

| Vérification | Commande | Résultat |
|---|---|---|
| Typage TypeScript strict | `npm run typecheck` | ✅ aucune erreur |
| Tests unitaires et d'intégration | `npm test` | ✅ **104 / 104** (8 fichiers) |
| Tests de bout en bout (Chromium, 1024×600 et 1280×720) | `npm run test:e2e` | ✅ **19 réussis**, 1 ignoré volontairement (voir §3) |
| Build de production | `npm run build` | ✅ JS 137,7 Ko (45,9 Ko gzip), CSS 21,9 Ko (4,0 Ko gzip) |
| APK de debug (natif) | `npm run android:build` | ✅ `BUILD SUCCESSFUL` (Gradle 8.14.3), APK 4,3 Mo |
| Image Docker de vérification | `docker build --target verify .` | ✅ 104 / 104 tests dans le conteneur, build OK |
| APK via Docker (cache vide) | `docker build --target apk --output … .` | ✅ `BUILD SUCCESSFUL`, APK + clé de debug exportés |
| Mise à jour sans perte de données (Docker) | 2ᵉ build avec `--secret id=debug_keystore,…` | ✅ même certificat de signature (SHA-256 `637713dd…2aba`) que le 1ᵉʳ build |
| Captures d'écran (1024×600) sur tous les écrans | script Playwright | ✅ aucune erreur console ; captures dans `docs/screenshots/` |

### 2. Tests unitaires et d'intégration (Vitest)

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `core.test.ts` | 10 | Store, bus d'événements (isolation des erreurs), journal circulaire, UUID v4, réglages (défauts, correction champ par champ, persistance, refus d'une valeur invalide, JSON corrompu) |
| `location.test.ts` | 12 | Géodésie (Paris–Londres ≈ 343,5 km), cycle de conduite simulé, NMEA (somme de contrôle, RMC/GGA, fusion), service de localisation (indisponible, doublons, position périmée, source remplacée, provenance « simulated ») |
| `obd.test.ts` | 20 | Décodage PID SAE J1979, masques de PID, état MIL, codes défaut (ligne K 3 codes/trame, CAN multi-trames, aucune description inventée), **garde lecture seule (mode 04 refusé sans rien écrire)**, client ELM327 contre le simulateur (init, protocole, défauts, calculateur injoignable, délai dépassé, perte de liaison), service OBD (reconnexion, nouvelle tentative) |
| `trips-storage.test.ts` | 14 | Même contrat exécuté sur le dépôt mémoire **et** IndexedDB ; persistance après fermeture/réouverture |
| `recorder.test.ts` | 13 | Distance, durée, écriture par lots, filtres qualité, distance estimée sur coupure GPS, **jamais de mélange mesuré/simulé**, option sans tracé, mode automatique, reprise après redémarrage (uniquement avec la même source), clôture « interrompu », réécriture après échec de stockage |
| `exchange-vehicle-probe.test.ts` | 14 | Export JSON → réimport identique, déduplication par UUID sans écrasement, entrées invalides, GPX 1.1 signalant la simulation, vitesses GPS/OBD distinctes, vitesse dérivée « estimée », valeurs périmées, alertes (aucune sans données fraîches), sonde système (WebView trop ancienne) |
| `kernel.test.ts` | 5 | Démarrage complet sans source simulée, repli signalé si IndexedDB échoue, mode démonstration sans modifier les réglages, trajet simulé de bout en bout, changement de source à chaud |
| `design-tokens.test.ts` | 16 | Contrastes (texte principal ≥ 7:1, secondaire ≥ 4,5:1, états ≥ 3:1) dans les deux thèmes, violet « simulation » distinct des couleurs d'état, variables CSS, tailles de texte, cibles ≥ 64 px |

### 3. Tests de bout en bout (Playwright, build de production)

Exécutés sur deux résolutions d'autoradio hypothétiques : **1024×600** et **1280×720**.

| Scénario | 1024×600 | 1280×720 |
|---|---|---|
| Démarrage puis accueil, interruption d'un toucher | ✅ | ✅ |
| Tous les écrans et sections s'affichent sans erreur ; **toute cible tactile ≥ 64 px** (mesurée dans le DOM) | ✅ | ✅ |
| L'accueil tient sur un écran sans défilement | ✅ | ✅ |
| Sans source : aucune valeur, aucun badge simulation, raisons affichées | ✅ | ✅ |
| Localisation refusée : démarrage de trajet bloqué avec la raison | ✅ | ✅ |
| Position réelle (injectée par le navigateur) jamais marquée simulée | ✅ | ✅ |
| OBD simulé : connexion, protocole ligne K, badges SIM | ✅ | ✅ |
| Réglages : thème et réduction des animations appliqués et persistés après rechargement | ✅ | ✅ |
| Activation du simulateur OBD depuis les réglages | ✅ | ✅ |
| Cycle complet de trajet : démarrer, 60 s simulées, arrêter, liste, détail, **persistance après rechargement**, export JSON (contenu vérifié), réimport (doublon détecté), suppression confirmée, réimport dans une base vide | ✅ | ignoré (parcours long, une seule résolution suffit) |

### 4. APK Android

| Propriété (lue avec `aapt2`) | Valeur |
|---|---|
| Paquet / version | `fr.poloos.app` / 0.1.0 (code 1) |
| SDK minimal / cible | 24 (Android 7) / 36 |
| Permissions | `INTERNET`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `WRITE_EXTERNAL_STORAGE` (≤ Android 9) |
| Lanceur | Activité `MainActivity` en catégorie LAUNCHER uniquement (pas HOME) |
| Signature | Clé de debug (non destinée à la publication) |

### 5. Ce qui n'a PAS été testé

| Élément | Raison | Où le vérifier |
|---|---|---|
| Exécution de l'APK sur un appareil ou un émulateur Android | Aucun autoradio ; pas d'accélération matérielle (KVM) pour un émulateur dans cet environnement | `hardware/HEAD_UNIT_VERIFICATION.md` |
| WebView réelle de l'autoradio (version, performances avec 1 Go de RAM) | Matériel absent | idem |
| Caméra de recul avec Polo OS installé | Véhicule absent | `VEHICLE_CHECKLIST.md` |
| Adaptateur OBD réel, protocole du véhicule | Matériel absent ; le client ELM327 n'a été testé que contre le simulateur | `hardware/OBD_STUDY.md` § 5 |
| Web Serial avec un vrai port | Pas de port série physique | `INSTALL.md` § 6 |
| GPS réel en roulant | Position injectée par le navigateur uniquement | `VEHICLE_CHECKLIST.md` |
| Bouton « Navigation » (`geo:`) et export vers `Documents/PoloOS/` sur Android | Code natif non exécuté | `VEHICLE_CHECKLIST.md` |
| Sélecteur de fichiers pour l'import sur Android | idem | idem |

### 6. Anomalies trouvées pendant les tests, et corrigées

| Constat | Correction |
|---|---|
| Après un rechargement sans mode démo, un trajet **simulé** encore ouvert était repris alors que la source active était le GPS réel | La reprise exige désormais la même source ; la localisation démarre avant la reprise ; test ajouté. |
| Bouton « Démarrer un trajet » actif alors que la localisation était en erreur | Blocage avec la raison affichée ; test de bout en bout ajouté. |
| « Aucune alerte active » affiché alors que l'OBD était désactivé (absence de surveillance présentée comme un bon état) | Message « Surveillance moteur inactive (OBD non connecté) ». |
| Écriture sur un port fermé remontée comme erreur générique | Classée « perte de liaison » (déclenche la reconnexion) ; test ajouté. |
| Année NMEA sur deux chiffres mal interprétée (2094 au lieu de 1994) | Pivot à 80 ; test ajouté. |
| Débordements de mise en page en 1024×600 (raccourcis, accueil avec trajet actif, badges étirés, libellés tronqués) | Corrigés ; test « accueil sans défilement » ajouté. |
| Cibles des contrôles segmentés à 56 px | Portées à 64 px ; contrôle automatique sur tous les écrans. |
| Build Docker : une couche en cache contenait un mauvais certificat de proxy (spécifique à l'environnement de test) | Cache purgé, build reconstruit de zéro avec succès ; le Dockerfile précise qu'un seul certificat PEM est attendu. |

### 7. Dépendances

`npm audit` : 5 vulnérabilités « modérées », toutes dans la chaîne d'outils de build (`@preact/preset-vite` → `vite-prerender-plugin` → `css-what`), pour une fonction de pré-rendu non utilisée. Aucune dans le code livré dans l'application. La correction proposée par npm rétrograderait `@preact/preset-vite` (changement majeur) : non appliquée, à réévaluer à la prochaine mise à jour.

### 8. Reproduire

```bash
npm ci
npm run verify                      # typecheck + unitaires + build + bout en bout
docker build --target verify .      # même vérification (hors bout en bout) dans Docker
```
