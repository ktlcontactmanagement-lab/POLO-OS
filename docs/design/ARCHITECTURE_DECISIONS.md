# Décisions d'architecture recommandées — Polo OS « Copper Edition »

*Ces décisions complètent les ADR existantes (`docs/architecture/DECISIONS.md`). Statut par défaut : **proposée**. Elles deviennent « acceptée » après validation de l'utilisateur et, quand c'est indiqué, après la preuve de concept correspondante (`POC_PLAN.md`).*

| N° | Sujet | Statut | Dépend d'un test matériel |
|---|---|---|---|
| D-01 | Garder Capacitor + greffons natifs | Proposée, avec seuil de performance | Oui (P-08) |
| D-02 | Lancer Waze et les autres applications par intent | Proposée | Oui (P-01) |
| D-03 | Retour vers Polo OS ; lanceur en option réversible | Proposée, révise l'ADR-006 | Oui (P-02) |
| D-04 | Multitâche : modes A, B, C | Proposée | Oui (P-02) |
| D-05 | Téléphonie : application native conservée | Proposée | Oui (P-03, P-04) |
| D-06 | Audio : focus audio Android, aucun son par défaut | Proposée | Oui (P-05) |
| D-07 | Interface « état des ouvrants » indépendante de la source | Proposée | Non |
| D-08 | Représentation de la Polo : rendu précalculé d'un modèle 3D issu de photos | **Intégration validée ; modèle à refaire** (photos de la Polo de l'utilisateur) | Oui (P-08 : lecture vidéo) |
| D-09 | Jetons Copper et police Inter | Proposée | Non |
| D-10 | Cinq états de données, indicateur de simulation global | Proposée | Non |
| D-11 | Maquette isolée avant refonte | **Appliquée** | Non |
| D-12 | Organisation de la navigation | Proposée | Non |

---

## D-01 — Garder Capacitor, ajouter des greffons natifs ciblés

**Contexte** — Le brief demande de « privilégier une application Android native ou compatible avec l'environnement existant ». L'application actuelle est une application web dans une coque native Capacitor : elle est déjà une vraie application Android installable, et 104 tests unitaires et 19 tests de bout en bout couvrent sa logique.

**Options**

| Option | Pour | Contre |
|---|---|---|
| A. Capacitor + greffons Kotlin ciblés | Conserve le cœur testé ; l'interface web gère bien le vectoriel et les animations simples ; les fonctions Android (lancement d'applications, focus audio, lanceur) passent par de petits greffons natifs | Dépend de la WebView de l'autoradio ; un pont JS ↔ natif à maintenir |
| B. Réécriture Kotlin / Jetpack Compose | Accès Android direct, performances prévisibles | Réécriture complète de la logique et des tests ; délai important ; aucun bénéfice démontré tant que l'appareil n'est pas mesuré |

**Décision proposée** — Option A. Le code natif est limité à ce que la WebView ne peut pas faire : lancement d'applications, présence d'un paquet, icône d'application, focus audio, activation éventuelle du mode lanceur.

**Seuil de remise en cause (mesuré par P-08 sur l'autoradio)** — Si l'animation de démarrage ou les transitions ne tiennent pas une fluidité acceptable (objectif : pas de saccade visible, images manquées < 5 % sur la séquence de démarrage), si la réponse au toucher dépasse environ 100 ms, ou si la mémoire de l'application dépasse durablement 250 Mo sur 1 Go, on étudie d'abord la simplification des effets, puis seulement une interface native pour les écrans concernés.

## D-02 — Lancer Waze et les autres applications par intent

**Contexte** — Le brief interdit de recréer Waze dans une WebView. Polo OS doit lancer l'application installée et indiquer clairement quand elle est indisponible.

**Décision proposée**

- Greffon natif `AppLauncher` :
  - `isInstalled(paquet)` ;
  - `launch(paquet)` via `PackageManager.getLaunchIntentForPackage` ;
  - `icon(paquet)` pour afficher l'icône réelle ;
  - `openSettings(paquet)` vers la fiche de l'application.
- **Visibilité des paquets (Android 11 et plus)** : déclarer dans le manifeste un bloc `<queries>` listant les paquets utilisés (Waze et les applications choisies). Sinon, Android masque leur présence à une application ciblant l'API 30 ou plus (c'est le cas : targetSdk 36).
- **Waze** : paquet supposé `com.waze`, à confirmer sur l'appareil. Waze publie une documentation de liens profonds (« deep links ») permettant de lancer une recherche ou un itinéraire ; elle sera consultée et testée avant toute utilisation. La V1 se limite à ouvrir l'application.
- **Application absente** : le raccourci reste visible, atténué, avec la raison (« Non installée ») et aucune action trompeuse.
- Les paquets choisis sont stockés dans les réglages locaux (raccourcis configurables).

**Conséquence** — Ajout d'un bloc `<queries>` au manifeste. Changement additif : aucune permission supplémentaire n'est nécessaire pour lancer une application.

## D-03 — Retour vers Polo OS ; mode lanceur en option réversible (révision proposée de l'ADR-006)

**Contexte** — Après avoir ouvert Waze, l'utilisateur doit pouvoir revenir vite. Depuis Android 10, une application en arrière-plan **ne peut pas** se remettre d'elle-même au premier plan, sauf exceptions (dont l'autorisation de superposition, déconseillée ici). Polo OS ne pourra donc pas « revenir seul » après un appel ou une navigation.

**Décision proposée**

1. **Par défaut (ADR-006 inchangée)** : Polo OS reste une application ordinaire. Le retour se fait par le bouton d'accueil ou de retour de l'autoradio, ou par la liste des applications récentes. C'est à mesurer en P-02.
2. **Option « Utiliser Polo OS comme écran d'accueil »**, désactivée par défaut :
   - un `activity-alias` porteur des catégories `HOME` et `DEFAULT` est activé ou désactivé depuis les Réglages (`PackageManager.setComponentEnabledSetting`) ;
   - le bouton d'accueil de l'autoradio ramène alors à Polo OS ;
   - test d'abord avec « une seule fois » ;
   - **réversible** : désactiver l'alias rend la main au lanceur du fabricant.
3. **Conditions préalables** :
   - test marche arrière engagée (la caméra de recul doit rester prioritaire) ;
   - test de la fonction de démarrage automatique de l'autoradio ;
   - vérification que le lanceur du fabricant reste accessible.
4. **Aucune superposition** (`SYSTEM_ALERT_WINDOW`) pour forcer un retour : intrusif, et souvent masqué ou limité par les fabricants.

**Statut** — L'ADR-006 reste en vigueur. Cette révision ne sera acceptée qu'après validation de l'utilisateur et réussite de P-02.

## D-04 — Multitâche : modes A, B et C

| Mode | Description | Mécanisme Android | Disponibilité |
|---|---|---|---|
| A. Principal + lancement | Polo OS ouvre Waze en plein écran ; retour par l'accueil | Intent standard | Attendue partout |
| B. Bascule rapide | Raccourci du dock et retour en un geste ; Polo OS conserve son écran et ses données | Intent + état conservé + éventuellement lanceur (D-03) | Attendue, ergonomie à mesurer |
| C. Écran partagé | Waze et Polo OS côte à côte | Multi-fenêtre (Android 7 et plus) ; `FLAG_ACTIVITY_LAUNCH_ADJACENT` agit seulement quand l'écran partagé est déjà actif | **Dépend du fabricant** : à tester |

**Décision proposée** — Le produit repose sur A et B. C est une amélioration conditionnelle : la maquette montre l'intention (colonne compacte de Polo OS), sans promesse. L'image dans l'image (Android 8 et plus) pour un Polo OS miniature est notée mais non prioritaire : elle dépend aussi du fabricant. L'état de Polo OS (écran, trajet en cours, liaison OBD) est conservé quand il passe en arrière-plan. Le trajet continue d'être enregistré si les tests montrent que l'application n'est pas arrêtée par le système ; sinon, on étudie un service de premier plan avec notification, en le documentant.

## D-05 — Téléphonie : l'application native de l'autoradio reste responsable

**Contexte** — Sur ce type d'autoradio, les appels passent en général par un module Bluetooth et une application du fabricant. Le brief interdit un faux écran d'appel et l'accès inutile aux contacts ou au journal.

**Décision proposée**

- Polo OS **lance** l'application téléphone de l'autoradio (paquet relevé en P-03). Il n'affiche aucun écran d'appel et ne demande ni `READ_CONTACTS`, ni `READ_CALL_LOG`, ni `CALL_PHONE`.
- Les appels entrants restent gérés par l'autoradio. P-04 vérifie que décrocher, refuser et raccrocher fonctionnent quand Polo OS est au premier plan, puis comment revenir à la navigation.
- Aucun accès au microphone ni aux flux audio d'appel.

## D-06 — Audio : focus audio Android, aucun son de Polo OS par défaut

**Décision proposée**

- Polo OS **n'émet aucun son** par défaut : pas de son de démarrage, pas de clic.
- Si un son est ajouté plus tard (alerte critique, par exemple), il passe par `AudioManager.requestAudioFocus` avec des `AudioAttributes` adaptés (usage d'alerte ou d'assistance) et un focus transitoire qui laisse la musique se baisser puis reprendre.
- Aucun mixage propriétaire, aucune capture de flux. P-05 vérifie la coexistence avec Waze et la musique, l'autoradio pouvant router l'audio à sa façon.
- L'affichage « en cours de lecture » exige l'accès aux sessions multimédia (`MediaSessionManager`), donc l'activation par l'utilisateur d'un service d'écoute des notifications. Il est **reporté** et ne sera proposé qu'avec un consentement explicite. D'ici là, aucun mini-lecteur factice n'est affiché.

## D-07 — État des ouvrants : interface indépendante de la source

**Décision proposée** — Un contrat unique, consommé par la vue de dessus :

```ts
type OpeningId = 'frontLeft' | 'frontRight' | 'rearLeft' | 'rearRight' | 'tailgate';
type OpeningState = 'open' | 'closed' | 'unknown';
interface BodyStateSnapshot {
  source: 'none' | 'simulated' | 'measured';
  states: Partial<Record<OpeningId, OpeningState>>; // absent = non fourni par la source
  at?: number;                                        // horodatage de la mesure
  reason?: string;                                    // ex. « OBD-II standard : non disponible »
}
```

- `source: 'none'` est la valeur par défaut. La vue est alors atténuée et l'écran explique pourquoi (maquette, écran Véhicule « sources réelles »).
- Le simulateur produit `source: 'simulated'`, signalé par l'indicateur global.
- Une future source mesurée (si P-09 en trouve une) s'ajoute sans modifier l'interface.
- 3 ou 5 portes : la vue de dessus accepte les deux (`doors: 3 | 5`). La Polo de l'utilisateur est une **3 portes** (15/12/2026) : c'est la valeur par défaut et celle de la maquette.

## D-08 — Représentation de la Polo : vectoriel maintenant, rendu précalculé ensuite

| Version | Contenu | Coût sur l'appareil | Prérequis |
|---|---|---|---|
| V1 (maquette) | Profil et vue de dessus SVG dessinés à partir des dimensions publiées ; démarrage par tracé lumineux | Très faible (quelques chemins SVG, opacité et transformations) | Aucun |
| V2 (option) | Vidéo de 3 à 4 s rendue depuis un modèle 3D de Polo 9N : vue 3/4 avant, éclairage cuivre | Décodage vidéo matériel, quelques centaines de Ko à ~1,5 Mo | **Modèle 3D sous licence compatible**, ou modélisation commandée ; rendu hors appareil |

**Révision (ébauche v1, en attente de validation)** — La silhouette vectorielle V1 a été jugée « pas fidèle » par l'utilisateur. À sa demande, la V2 a été avancée avec un modèle généré à partir de photos plutôt qu'acheté ou commandé :
- 4 photos d'une même Polo 9N, en domaine public (Wikimedia Commons) ;
- générateur open source TRELLIS (licence MIT) ;
- rendus hors appareil : vidéo de démarrage de 2,8 s et image fixe de l'Accueil.

Ce chemin lève la question de licence du modèle. Provenance, paramètres et limites : `docs/design/3d/README.md`. La maquette en tient compte. L'application n'est pas modifiée tant que l'ébauche n'est pas validée.

**Retour de l'utilisateur (15/12/2026)** — **L'intégration est validée** : vidéo de démarrage précalculée et image fixe identique sur l'Accueil. **Le modèle est à refaire en profondeur** à partir de photos de la Polo de l'utilisateur, une 3 portes **noire** (protocole : `docs/design/3d/PROTOCOLE_PHOTOS.md`). L'application ne reçoit le rendu qu'avec le modèle v2 validé.

*Texte initial :* V1 maintenant. V2 seulement après accord sur le budget et sur la licence du modèle. Aucun moteur 3D temps réel n'est embarqué. Format V2 étudié :

- H.264 (profil Main), 1024×600 ou à la résolution réelle de l'écran, 30 images/s, sans piste audio ;
- image finale identique à l'Accueil pour un enchaînement sans saut ;
- le décodage H.264 matériel est attendu sur Android, mais il sera **vérifié en P-08**.

Un profil statique (image fixe) sert de repli si la vidéo ne se lit pas.

## D-09 — Jetons Copper et police Inter

- Les jetons sont définis dans une source unique en TypeScript (comme l'ADR-008). Valeurs et contrastes : `DESIGN_SYSTEM.md`.
- **Inter** (police variable, licence SIL Open Font License 1.1) est **embarquée** dans l'application (paquet `@fontsource-variable/inter`) : aucun chargement réseau. Seul le sous-ensemble latin est nécessaire en production.
- Lors de l'intégration, les jetons de la maquette remplacent ceux de `src/ui/theme/tokens.ts`. Le test de contraste existant (`design-tokens.test.ts`) est adapté aux nouvelles couleurs, sans abaisser ses seuils.

## D-10 — Cinq états de données, un seul indicateur de simulation

| État | Rendu |
|---|---|
| Réel, frais | Valeur en texte principal, unité séparée |
| Réel, ancien | Valeur en texte secondaire, âge en ambre (« il y a 14 s ») |
| Simulé | Valeur normale ; **un seul** indicateur « Simulation » dans la barre d'état, plus l'icône de liaison en violet ; la provenance détaillée reste lisible dans Diagnostic |
| Indisponible | « — » et la raison (« OBD non connecté ») |
| Erreur | « — », pictogramme rouge et raison (« Réponse invalide ») |

Le modèle de provenance existant (`measured`, `simulated`, `estimated`) est conservé. L'état « ancien » existe déjà (valeurs périmées) ; seul le **rendu** change. Les enregistrements de provenances différentes (liste de trajets) gardent une étiquette par élément, puisque la liste peut les mélanger.

## D-11 — Maquette isolée avant la refonte (appliquée)

La maquette vit dans `mockup/` avec sa propre configuration Vite (`vite.mockup.config.ts`, `npm run mockup:dev`). Elle n'est importée ni par `src/` ni par l'APK, ce qui est vérifié : le build de l'application ne contient aucun code de la maquette. Elle sert à valider la direction avant de toucher l'application.

## D-12 — Navigation

**Décision proposée** — Un dock inférieur persistant de 84 px remplace le rail latéral : il libère la largeur pour la composition horizontale et rapproche les commandes du conducteur. Il contient trois groupes séparés par un filet :

1. écrans Polo OS : Accueil, Conduite, Véhicule ;
2. applications externes, marquées d'une flèche ↗ : Waze, Téléphone, Musique ;
3. Applications (raccourcis, Trajets, Diagnostic, Réglages).

Diagnostic, Trajets et Réglages restent à deux touchers. L'écran partagé a son propre gabarit compact, sans dock.
