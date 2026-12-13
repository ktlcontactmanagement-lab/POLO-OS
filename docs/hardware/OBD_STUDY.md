# Étude OBD-II — Polo 9N 2003, 1.2 essence

## 1. Ce que l'on sait (et ne sait pas)

| Point | Statut |
|---|---|
| Prise OBD-II (16 broches) | Présente sur ce véhicule (obligation européenne EOBD pour les essences dès 2001). Emplacement à relever. |
| Couche physique | **Ligne K** probable (pas de CAN moteur sur ce modèle de 2003 selon les pistes disponibles). |
| Protocole | **Non confirmé** : ISO 9141-2 selon une page commerciale, KWP2000 (ISO 14230) possible selon les calculateurs VAG de l'époque ; certains modules VAG ne parlent que KWP-1281 (protocole constructeur, hors OBD-II générique). [Sources](../SOURCES.md#protocole-obd-de-la-polo-9n-2003-12). |
| PID pris en charge | Inconnus : ils seront lus sur le véhicule (PID 00/20/40) et affichés dans *Diagnostic › Véhicule*. |
| Retour d'expérience | Un propriétaire de Polo 9N 1.2 de 2003 signale que plusieurs adaptateurs n'ont pas réussi à joindre le calculateur. Cause inconnue (adaptateur bas de gamme, protocole, contact). |

## 2. Ce que fait Polo OS aujourd'hui

- **Initialisation ELM327** : `ATZ`, `ATE0`, `ATL0`, `ATS0`, `ATH0`, `ATAT1`, puis `ATSP<n>` (automatique par défaut, ou forcé : `3` ISO 9141-2, `4` KWP 5 bauds, `5` KWP init rapide — réglable dans *Réglages › Sources › OBD-II › Protocole*).
- **Connexion au calculateur** : `0100` avec délai de 15 s (l'initialisation 5 bauds de la ligne K est lente), puis `ATDPN` pour afficher le protocole réellement retenu.
- **Découverte** : lecture des PID pris en charge (`0100`, `0120`, `0140`) ; seuls ceux-ci sont interrogés.
- **Interrogation par priorité** : régime et vitesse à chaque cycle, charge et papillon un cycle sur deux, températures un sur dix, etc. Débit ligne K limité : quelques trames par seconde au mieux.
- **Défauts** : mode 03 (mémorisés), 07 (en attente), statut MIL et nombre de défauts (PID 01). Libellés génériques SAE J2012 uniquement ; un code constructeur est affiché comme tel, sans description inventée.
- **Tension** : `ATRV` (tension mesurée par l'adaptateur, donc à la prise OBD) ; signalée comme « adaptateur », pas comme tension batterie mesurée par le calculateur.
- **Robustesse** : file de commandes sérialisée, attente de l'invite `>`, délais, détection de perte de liaison, reconnexion avec temporisation croissante, état « véhicule injoignable » (contact coupé) distinct de « adaptateur absent ».
- **Lecture seule** : liste blanche (ADR-005). `04` (effacement des défauts) est refusé avant d'atteindre l'adaptateur ; testé.
- **Simulateur** : un ELM327 simulé (écho, `SEARCHING...`, latence, init ligne K, coupure) permet de tester tout ce qui précède sans véhicule.

## 3. Choix de l'adaptateur

| Critère | Recommandation |
|---|---|
| Liaison | **USB** de préférence : les piles Bluetooth des autoradios Android gèrent souvent mal le profil série des adaptateurs. |
| Puce | ELM327 authentique ou compatible sérieux (STN11xx/STN21xx des OBDLink). Les clones « ELM327 v1.5 / v2.1 » bon marché sont souvent incomplets, en particulier sur ligne K. |
| Protocoles | ISO 9141-2 **et** ISO 14230-4 explicitement listés. |
| Référence proposée | **OBDLink SX USB** (protocoles annoncés : ISO 9141-2, ISO 14230-4, CAN, J1850 ; ~50 $ / ~60 £). |
| Alternative | vLinker FS USB : moins cher, mais protocoles ligne K **non listés explicitement** → à confirmer avant achat. |

## 4. Travail restant pour l'OBD réel

1. **Sur PC d'abord** (aucun développement nécessaire) : Chrome ou Edge sur Windows, adaptateur USB branché à la voiture (portable dans l'habitacle), *Réglages › Sources › OBD-II › Adaptateur : « Port série »*, puis *Diagnostic › Véhicule › « Choisir le port série »*. Cela valide le protocole et les PID réels avec le code existant.
2. **Transport natif Android** : greffon Capacitor « USB série » (familles de puces FTDI, CP210x, CH34x, PL2303 à confirmer selon l'adaptateur choisi), exposé via l'interface `SerialLink` existante. Le reste du code OBD ne change pas.
3. **Option Bluetooth** (secondaire) : greffon SPP, à n'essayer que si l'autoradio appaire correctement l'adaptateur.

## 5. Procédure d'essai sur le véhicule (lecture seule)

1. Véhicule à l'arrêt, frein à main serré, en extérieur si le moteur doit tourner.
2. Brancher l'adaptateur **contact coupé**. Vérifier qu'il ne gêne pas les pédales.
3. Mettre le contact (sans démarrer) : Polo OS doit passer par « Recherche du protocole » puis « Connecté au calculateur ». Noter le protocole affiché.
4. Relever : PID pris en charge, standard OBD déclaré (PID 1C), état MIL, défauts mémorisés et en attente.
5. Démarrer le moteur : vérifier régime, température, cohérence de la vitesse (calculateur vs GPS) lors d'un court trajet **conduit par une autre personne** ou en consultant les valeurs à l'arrêt seulement. Ne jamais manipuler l'écran en conduisant.
6. Couper le contact : vérifier l'état « Véhicule injoignable » puis la reconnexion automatique au contact suivant.
7. Si la détection automatique échoue : forcer successivement `3`, `4`, `5` dans les réglages. Consigner les résultats dans `VEHICLE_CHECKLIST.md`.

**À ne pas faire** : effacer des défauts, utiliser des commandes constructeur, laisser l'adaptateur branché moteur arrêté plusieurs jours sans avoir vérifié sa consommation.
