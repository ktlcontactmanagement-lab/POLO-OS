# Installation, exécution et build

Environnement visé : **Windows + WSL2 (Ubuntu 24.04 recommandé)**, éventuellement Docker. Aucun serveur, aucun compte, aucune clé d'API.

## 1. Prérequis

| Outil | Version | Pour |
|---|---|---|
| Node.js | 22 LTS (≥ 22) | Tout |
| Git | récent | Cloner le dépôt |
| JDK | 21 | APK Android (sauf build Docker) |
| SDK Android (outils en ligne de commande) | platform 36, build-tools 36.0.0 | APK Android (sauf build Docker) |
| Docker Desktop (option) | récent, intégration WSL2 activée | Build reproductible sans installer JDK ni SDK |
| Chrome ou Edge sous Windows (option) | récent | Essais OBD réels via USB (Web Serial) |

## 2. Lancer l'application en développement

Dans WSL2 :

```bash
git clone <url-du-dépôt> polo-os && cd polo-os
npm ci
npm run dev
```

Ouvrir dans le navigateur Windows :

- `http://localhost:5173/` — mode normal (localisation de l'appareil, OBD désactivé) ;
- `http://localhost:5173/?demo=1` — **mode démonstration** : GPS et calculateur simulés, signalés partout comme tels, sans modifier les réglages enregistrés.

Astuce : régler la fenêtre du navigateur sur 1024 × 600 (outils de développement › mode appareil) pour voir l'interface comme sur l'autoradio.

## 3. Vérifier

```bash
npm run typecheck     # TypeScript strict
npm test              # tests unitaires et d'intégration (Vitest)
npm run build         # build de production dans dist/
```

Tests de bout en bout (Chromium piloté par Playwright, version figée 1.63.0) — la première fois, installer le navigateur correspondant :

```bash
npx playwright install --with-deps chromium
npm run test:e2e
```

Tout d'un coup : `npm run verify`.

### Avec Docker (sans rien installer d'autre)

```bash
docker build --target verify -t polo-os-verify .
```

## 4. Construire l'APK Android de debug

### Option A — Docker (recommandé sous Windows)

```bash
docker build --target apk --output type=local,dest=out .
# → out/polo-os-debug.apk et out/debug.keystore
```

**Conserver `out/debug.keystore`** (hors du dépôt : `out/` est ignoré par git) et le fournir aux builds suivants, sinon chaque APK est signé avec une nouvelle clé et ne peut pas être installé par-dessus le précédent :

```bash
docker build --target apk --secret id=debug_keystore,src=out/debug.keystore --output type=local,dest=out .
```

### Option B — WSL2 natif

```bash
sudo apt install -y openjdk-21-jdk unzip
mkdir -p ~/android-sdk/cmdline-tools && cd /tmp
curl -fLo clt.zip https://dl.google.com/android/repository/commandlinetools-linux-17093898_latest.zip
unzip -q clt.zip && mv cmdline-tools ~/android-sdk/cmdline-tools/latest
export ANDROID_HOME=~/android-sdk
yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses
$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0"

cd ~/polo-os
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
npm run android:build
# → android/app/build/outputs/apk/debug/app-debug.apk
```

## 5. Installer sur l'autoradio

1. Lire d'abord `docs/hardware/HEAD_UNIT_VERIFICATION.md` (identification, essai de la caméra de recul).
2. Copier l'APK sur une clé USB, l'ouvrir depuis le gestionnaire de fichiers de l'autoradio, autoriser l'installation d'applications de cette source (réglage réversible).
3. Alternative si le débogage USB ou sans fil est disponible : `adb install -r polo-os-debug.apk`.
4. Au premier lancement : autoriser la localisation si l'on veut utiliser le GPS de l'autoradio.

Mise à jour : réinstaller un APK plus récent signé avec la **même clé** ; les données sont conservées. En WSL2 natif, la clé `~/.android/debug.keystore` est réutilisée automatiquement ; avec Docker, voir § 4 option A. Un APK signé avec une autre clé oblige à désinstaller : **exporter les trajets avant**. L'APK 0.2.0 est signé avec la même clé que la 0.1.0 et l'installe donc par-dessus sans perte de données. L'APK de test fourni avec la version 0.1.0 est accompagné de sa clé de debug (`debug.keystore`, transmise à part, jamais versionnée) : la placer dans `out/` pour que vos builds Docker puissent le mettre à jour.

Désinstallation : Paramètres › Applications › Polo OS. Efface les données locales.

## 6. Essai OBD réel depuis un PC (avant tout développement Android)

1. Adaptateur OBD **USB** branché à la voiture et à un portable Windows.
2. `npm run dev` dans WSL2, puis ouvrir `http://localhost:5173/` dans **Chrome ou Edge sous Windows** (Web Serial n'existe pas dans Firefox ni dans les WebView Android).
3. *Réglages › Sources › OBD-II › Adaptateur* : « Port série » ; débit 38 400 (ou celui de l'adaptateur).
4. *Diagnostic › Véhicule* › « Choisir le port série ».
5. Suivre la procédure de `docs/hardware/OBD_STUDY.md` § 5.
