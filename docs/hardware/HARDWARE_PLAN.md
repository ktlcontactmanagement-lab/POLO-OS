# Plan matériel

*Les prix sont **indicatifs**. Ceux qui sont sourcés renvoient à `docs/SOURCES.md` (relevés de décembre 2026) ; les autres sont des **estimations non sourcées**, signalées comme telles, à vérifier avant tout achat.*

## 1. Les quatre options

### Option A — Application sur l'autoradio existant

Polo OS s'installe comme une application Android ordinaire (APK). L'autoradio reste intact.

- **Apporte** : coût quasi nul, aucun risque matériel, retour arrière immédiat (désinstallation), caméra de recul et fonctions d'origine préservées.
- **Limites** : dépend de la WebView et de la version d'Android réelles ; aucun contrôle sur l'allumage et la mise en veille (gérés par le MCU de l'autoradio) ; Android peut suspendre une application en arrière-plan ; piles Bluetooth souvent incompatibles avec les adaptateurs OBD ([sources](../SOURCES.md#autoradios-android-et-adaptateurs-obd-bluetooth)).
- **Risque** : très faible.

### Option B — Modification du firmware de l'autoradio

- **Apporte** : contrôle du démarrage, du lanceur, des services système.
- **Risques** : appareil inutilisable (« brique ») ; perte de la caméra de recul, de la radio, du Bluetooth mains libres ou de CarPlay/Android Auto (souvent liés à des composants propriétaires) ; incompatibilité entre firmware Android et firmware MCU ; absence fréquente de firmware officiel téléchargeable pour ces autoradios.
- **Conditions préalables, toutes obligatoires** : identification exacte (modèle, carte mère, processeur, version MCU, version système) ; firmware compatible provenant d'une source fiable ; procédure de récupération crédible et documentée (mode de récupération, outil de flash du fabricant de la puce) ; sauvegarde complète ; liste des fonctions susceptibles d'être perdues.
- **Recommandation** : **non retenue** à ce stade. Aucun flashage n'est réalisé ni préparé.

### Option C — Calculateur indépendant (ex. Raspberry Pi) avec son propre écran

- **Apporte** : Linux maîtrisé de bout en bout (démarrage, services, journaux) ; accès direct aux interfaces (USB, série, éventuellement CAN — inutile sur cette Polo de 2003 à ligne K) ; enregistrement possible même lorsque l'autoradio dort.
- **Coûts réels** au-delà de la carte : écran supplémentaire (l'autoradio n'accepte en général pas d'entrée vidéo externe), alimentation automobile, intégration au tableau de bord.
- **Contraintes électriques et physiques à étudier avant tout montage** (§3).
- **Recommandation** : **non retenue**. Elle duplique l'écran existant sans bénéfice démontré.

### Option D — Hybride : autoradio (affichage) + petit calculateur (acquisition)

L'autoradio affiche Polo OS ; un petit calculateur caché lit l'OBD et le GPS, enregistre, et expose ses données à l'application par le réseau local (Wi-Fi ou USB).

- **Apporte** : acquisition fiable et continue, indépendante des limites d'Android ; l'interface reste sur l'écran existant. L'architecture de Polo OS le permet : il suffit d'ajouter des implémentations « distantes » de `SerialLink` / `LocationSource`, et le même code web peut tourner sur le calculateur.
- **Coûts** : ceux de l'option C (sans écran), plus la gestion d'énergie et une liaison locale à autoriser explicitement (aujourd'hui la CSP interdit toute connexion hors de l'application, voir ADR-009).
- **Recommandation** : **plan B**, à déclencher uniquement si l'option A montre une limite mesurée (WebView trop ancienne, arrêt intempestif de l'application, OBD inutilisable depuis l'autoradio).

## 2. Tableau comparatif

| Critère | A — Appli | B — Firmware | C — Calculateur + écran | D — Hybride |
|---|---|---|---|---|
| Risque pour l'autoradio / la caméra | Très faible | **Élevé** | Faible | Faible |
| Réversibilité | Totale | Incertaine | Totale | Totale |
| Coût indicatif | 50–70 € (adaptateur OBD) | 0 € (mais risque de remplacer l'autoradio) | 250–400 € *(estimation non sourcée)* | 200–300 € *(estimation non sourcée)* |
| Contrôle du démarrage | Non | Oui | Oui (calculateur) | Partiel (calculateur) |
| Fiabilité OBD | Bonne en USB, aléatoire en Bluetooth | Idem A | Bonne | Bonne |
| Travaux électriques | Aucun | Aucun | Oui | Oui |
| Délai de mise en œuvre | Immédiat | Long | Long | Moyen |
| **Verdict** | **Retenue maintenant** | Écartée | Écartée | Plan B conditionnel |

## 3. Si un calculateur est ajouté un jour (options C/D) : points à étudier

Aucun raccordement ne sera fait sans plan validé. À traiter avant tout achat :

| Sujet | Exigence |
|---|---|
| Alimentation | Convertisseur 12 V → 5 V de qualité automobile (supporte les surtensions et transitoires du réseau de bord), protégé par fusible, branché sur un circuit **après contact** existant (porte-fusible adapté) — jamais de dérivation improvisée sur un faisceau. |
| Démarrage moteur | La tension chute fortement pendant l'action du démarreur : le calculateur doit tolérer la chute ou être alimenté par une réserve (supercondensateur / batterie tampon). |
| Arrêt propre | Détection du contact coupé + réserve d'énergie de quelques dizaines de secondes + arrêt logiciel du système de fichiers. Sans cela : risque de corruption de la carte mémoire. |
| Décharge de la batterie | Consommation nulle (coupure physique) contact coupé ; à mesurer en conditions réelles. |
| Température | Habitacle très chaud en été, froid en hiver : boîtier ventilé ou passif adapté, emplacement à l'abri du soleil direct. |
| Fixation | Résistance aux vibrations, aucun câble gênant les pédales, les airbags ou la colonne de direction. |
| Stockage | SSD USB ou carte mémoire d'endurance ; système de fichiers en lecture seule pour la partie système si possible. |

## 4. Feuille de route matérielle

| Phase | Contenu | Coût indicatif | Condition de passage |
|---|---|---|---|
| **0 — Identification** | Relever modèle, Android, WebView, résolution, GPS interne, comportement en veille ; installer l'APK de debug ; essai en mode simulation. | 0 € | Checklist `HEAD_UNIT_VERIFICATION.md` remplie. |
| **1 — OBD en lecture seule** | Adaptateur USB à ligne K explicite. Référence : **OBDLink SX USB** (ISO 9141-2 et ISO 14230-4 annoncés, ~50 $ / ~60 £ — [sources](../SOURCES.md#adaptateurs-obd-usb-prix-relevés-indicatifs)). Câble OTG si l'autoradio n'a pas de port USB-A libre (*~5–10 €, estimation non sourcée*). Développement du transport série USB natif Android. Essai d'abord sur PC (Chrome, Web Serial), puis sur l'autoradio. | 55–70 € | Protocole du véhicule identifié, lecture stable du régime et de la température. |
| **1b — GPS (si absent)** | Si l'autoradio n'a pas de GPS exploitable : récepteur GPS USB émettant du NMEA (*~15–40 €, estimation non sourcée*). Le décodeur NMEA est déjà écrit et testé. | 0–40 € | Position fiable en roulant. |
| **2 — Plan B (si nécessaire)** | Option D : Raspberry Pi 5 4 Go (*~88–140 € selon revendeurs — [sources](../SOURCES.md#raspberry-pi-5-4-go-prix-en-euros-relevés)*) + alimentation automobile avec gestion d'arrêt, boîtier, stockage, câblage (*~80–150 €, estimation non sourcée*). Installation électrique validée au préalable, idéalement par un professionnel. | 200–300 € | Limite mesurée de l'option A, documentée. |

## 5. Points de vigilance permanents

- **Caméra de recul** : après chaque installation ou réglage, enclencher la marche arrière (véhicule à l'arrêt, frein serré, zone dégagée) et vérifier que l'image apparaît, Polo OS ouvert **et** fermé.
- **Pas de flashage**, pas de root, pas de modification système (ADR-006).
- **Pas de commande physique** du véhicule (ADR-005) : aucune ouverture, aucun démarrage à distance, aucune écriture calculateur.
