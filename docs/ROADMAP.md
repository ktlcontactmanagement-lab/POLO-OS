# Feuille de route

## Direction « Copper Edition » (décembre 2026)

| Phase | État |
|---|---|
| 1. Audit (`design/PROJECT_AUDIT.md`, `design/ARCHITECTURE_DECISIONS.md`) | Fait |
| 2. Direction artistique (`design/DESIGN_SYSTEM.md`, `design/SCREEN_CONCEPTS.md`, `design/ANIMATION_GUIDELINES.md`) | Fait, **en attente de validation** |
| 3. Maquette isolée (`mockup/`, captures `design/mockups/`) | Faite, **en attente de validation** |
| 4. Preuves de concept matérielles (`design/POC_PLAN.md`) | Plan écrit ; outil intégré à la 0.2.0 (Réglages › Tests autoradio) ; **aucun test réalisé sur l'autoradio** |
| 5. Intégration progressive dans l'application | Après validation de la maquette et résultats des tests P-01, P-02, P-08 |
| 6. Documentation et stabilisation | Continue |

## État de l'application — 0.2.0 (fonctions de la 0.1.0 + outil de test)

| Fonction | État |
|---|---|
| Accueil (heure, date, états des sources, accès rapides, fonctions indisponibles expliquées) | Fait |
| Démarrage (court, désactivable, interruptible, progression réelle) | Fait |
| Conduite (vitesse et sa source, trajet, position, paramètres moteur, alertes) | Fait |
| Trajets (enregistrement local, historique, détail avec tracé, export JSON/GPX, import sans doublon, suppression) | Fait |
| Diagnostic (OBD lecture seule, défauts, système, journal) | Fait — OBD réel via PC (Web Serial) ; **transport Android à écrire** |
| Réglages (affichage, sources, trajets/confidentialité, alertes, à propos) | Fait |
| Mode démonstration distinct des mesures | Fait |
| APK Android de debug | Fait — **jamais testé sur l'autoradio réel** |
| Navigation | Bouton vers l'application de navigation installée (non testé sur l'autoradio) ; pas de carte intégrée |

## Prochaines étapes, par ordre

### 1. Identification et premier essai sur l'autoradio *(utilisateur, sans développement)*
- Remplir `hardware/HEAD_UNIT_VERIFICATION.md` et la partie autoradio de `VEHICLE_CHECKLIST.md`.
- Installer l'APK, vérifier la caméra de recul, relever WebView et résolution.
- Ajuster la taille d'interface ; signaler tout écran illisible ou cible difficile à toucher.

### 2. OBD réel sur PC *(utilisateur + validation)*
- Acheter un adaptateur USB à ligne K (OBDLink SX USB recommandé).
- Essai lecture seule depuis Chrome sous Windows (`INSTALL.md` § 6) : protocole, PID, défauts.
- Ajuster les délais de la ligne K si nécessaire, en s'appuyant sur le journal (*Diagnostic › Journal*).

### 3. Transport USB série natif Android *(développement)*
- Greffon Capacitor implémentant `SerialLink` pour les puces USB-série courantes.
- Permission USB, reconnexion au branchement, tests sur l'autoradio.
- Même travail réutilisable pour un récepteur GPS USB NMEA (le décodeur existe déjà).

### 4. Fiabilité en conditions réelles *(développement + essais)*
- Comportement à la coupure du contact et à la veille de l'autoradio (reprise de trajet, vidage des écritures).
- Lancement automatique au démarrage si l'autoradio le permet (après validation de la caméra).
- Mesure de l'occupation mémoire sur 1 Go de RAM ; optimisation si nécessaire.
- Exportation du journal technique pour analyser les incidents.

### 5. Phase de références design *(utilisateur + design)*
- Direction Copper proposée (palette, Inter OFL, dock) : à valider (`design/REFERENCE_BRIEF.md`).
- Photos de la Polo réelle pour caler le dessin vectoriel ; logo définitif.

### 6. Fonctions suivantes *(à prioriser ensemble)*
- Statistiques de trajets (par semaine, par mois), carte hors ligne du tracé (tuiles locales, licence à vérifier).
- Rappels d'entretien saisis manuellement (vidange, contrôle technique) — données locales.
- Consommation estimée (si débit d'air ou pression d'admission disponibles) — affichée comme **estimation**.
- Signature de publication (clé de release conservée hors dépôt) et numérotation des versions.

### 7. Plan B matériel *(seulement si une limite mesurée l'exige)*
- Option D (`hardware/HARDWARE_PLAN.md`) : calculateur d'acquisition + affichage sur l'autoradio.

## Hors périmètre (décidé)

- Toute commande physique du véhicule.
- Tout flashage de l'autoradio.
- Toute intégration KTL OS, Clockify, facturation, clients ou rentabilité professionnelle.
