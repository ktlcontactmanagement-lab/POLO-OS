# syntax=docker/dockerfile:1.7
#
# Polo OS — build reproductible, sans rien installer sur la machine hôte.
#
#   Vérification (typecheck, tests unitaires, build web) :
#     docker build --target verify -t polo-os-verify .
#
#   APK Android de debug (+ sa clé de debug), copiés dans ./out :
#     docker build --target apk --output type=local,dest=out .
#   Builds suivants, avec la même clé (mise à jour sans perte de données) :
#     docker build --target apk --secret id=debug_keystore,src=out/debug.keystore --output type=local,dest=out .
#
# Derrière un proxy d'entreprise qui déchiffre le TLS : passer son certificat racine
#   --secret id=extra_ca,src=chemin/vers/ca.crt  (UN certificat PEM ; et --build-arg HTTPS_PROXY=...)
# Le certificat n'est jamais copié dans l'image.

ARG NODE_IMAGE=node:22-bookworm-slim
ARG JDK_IMAGE=eclipse-temurin:21-jdk-noble

# ---------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=secret,id=extra_ca,required=false \
    if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi; \
    npm ci --no-audit --no-fund

# ---------------------------------------------------------------------------
FROM deps AS verify
COPY . .
RUN npm run typecheck && npm test && npm run build

# ---------------------------------------------------------------------------
FROM ${JDK_IMAGE} AS android-sdk
ARG ANDROID_CMDLINE_TOOLS=17093898
ARG JAVA_TOOL_OPTIONS=""
ENV ANDROID_HOME=/opt/android-sdk
RUN apt-get update && apt-get install -y --no-install-recommends unzip curl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN --mount=type=secret,id=extra_ca,required=false \
    if [ -s /run/secrets/extra_ca ]; then \
      keytool -importcert -noprompt -alias extra-ca -file /run/secrets/extra_ca -cacerts -storepass changeit >/dev/null; \
      CURL_CA="--cacert /run/secrets/extra_ca"; \
    fi; \
    mkdir -p "$ANDROID_HOME/cmdline-tools" && cd /tmp && \
    curl -fsSL $CURL_CA -o clt.zip "https://dl.google.com/android/repository/commandlinetools-linux-${ANDROID_CMDLINE_TOOLS}_latest.zip" && \
    unzip -q clt.zip && mv cmdline-tools "$ANDROID_HOME/cmdline-tools/latest" && rm clt.zip && \
    yes | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" --licenses >/dev/null && \
    "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platform-tools" "platforms;android-36" "build-tools;36.0.0" >/dev/null

# ---------------------------------------------------------------------------
FROM android-sdk AS android-build
ARG JAVA_TOOL_OPTIONS=""
COPY --from=deps /usr/local/bin/node /usr/local/bin/node
COPY --from=deps /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm && \
    ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
WORKDIR /app
COPY --from=verify /app /app
# Clé de signature de debug : réutiliser celle d'un build précédent permet d'installer
# les mises à jour par-dessus l'ancienne version, SANS perdre les trajets enregistrés.
#   --secret id=debug_keystore,src=out/debug.keystore
RUN --mount=type=secret,id=debug_keystore,required=false \
    mkdir -p /root/.android && \
    if [ -s /run/secrets/debug_keystore ]; then cp /run/secrets/debug_keystore /root/.android/debug.keystore; fi && \
    npx cap sync android && \
    cd android && echo "sdk.dir=$ANDROID_HOME" > local.properties && \
    ./gradlew assembleDebug --no-daemon --console=plain

# ---------------------------------------------------------------------------
FROM scratch AS apk
COPY --from=android-build /app/android/app/build/outputs/apk/debug/app-debug.apk /polo-os-debug.apk
# À conserver (hors dépôt) et à repasser au build suivant, voir ci-dessus.
COPY --from=android-build /root/.android/debug.keystore /debug.keystore
