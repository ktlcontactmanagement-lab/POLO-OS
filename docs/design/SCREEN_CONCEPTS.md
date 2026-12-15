# Concepts d'écrans — Polo OS « Copper Edition »

*Chaque concept est implémenté dans la maquette isolée (`mockup/`, `npm run mockup:dev`, port 5180) et capturé dans `mockups/`. Toutes les valeurs affichées sont **illustratives**. Deux scénarios sont disponibles : « Simulation » (indicateur global actif) et « Sources réelles » (GPS présent, OBD absent, le cas le plus probable au premier essai).*

## Gabarit commun (1024 × 600, paysage)

```
┌──────────────────────────────────────────────────────────────┐ 44 px
│ TITRE            [ SIMULATION ]                 ⌖  ⏚  14:27 │ barre d'état
├──────────────────────────────────────────────────────────────┤
│                                                              │
│                    contenu (472 px)                          │
│                                                              │
├──────────────────────────────────────────────────────────────┤ 84 px
│ Accueil Conduite Véhicule │ Waze↗ Téléphone↗ Musique↗ │ Applis │ dock
└──────────────────────────────────────────────────────────────┘
```

Résolution réelle de l'autoradio **inconnue**. Le gabarit se recale sur la largeur réelle : la colonne secondaire et la scène de la voiture absorbent l'écart (1024 × 600 et 1280 × 720 sont déjà testés par les tests de bout en bout de l'application).

## 1. Démarrage — `mockups/01-demarrage-storyboard.png`

Séquence de 3,6 s, détaillée dans `ANIMATION_GUIDELINES.md`. Elle se termine **exactement** sur l'Accueil : la Polo du démarrage rejoint la position de celle de l'Accueil (élément partagé), puis le voile se retire. Un appui l'interrompt. Elle n'est jouée qu'au lancement à froid.

## 2. Accueil — `mockups/02-accueil.png`

- **Gauche (330 px)** : heure 112 px en Inter 200, date, puis trois lignes de contexte séparées par des filets :
  - Véhicule (alerte moteur ou « OBD non connecté ») ;
  - Trajet en cours ;
  - Ouvrants, qui mène à l'écran Véhicule.
- **Action principale** : « Naviguer avec Waze » (76 px, cuivre).
- **Droite** : la Polo 9N de profil, posée sur la ligne d'horizon graduée, avec une flaque de lumière cuivre et une ombre de contact. Légende « Polo 9N · 1.2 · 2003 », sans puissance : 55 ou 64 ch, inconnu.
- Pas de lecteur multimédia : il serait factice sans accès aux sessions multimédia (D-06).
- Pas d'état du téléphone : l'état Bluetooth de l'application du fabricant n'est pas accessible de façon fiable.

## 3. Conduite — `mockups/03-conduite.png`, `03b-conduite-sources-reelles.png`

- Vitesse en 200 px, unité « km/h » séparée, échelle graduée 0–160 avec remplissage cuivre et aiguille.
- Ligne de provenance : pastille, source, précision, âge (« GPS de l'autoradio · ±4 m · il y a 0,3 s »).
- Colonne droite : régime, liquide de refroidissement, trajet. Sans OBD : « — » et « OBD non connecté ».
- « Ouvrir Waze » en bas à droite, à portée du conducteur (conduite à gauche).
- Aucune animation continue pendant la conduite, en dehors de la mise à jour des valeurs.

## 4. Véhicule — `mockups/04-vehicule-simulation.png`, `04b-vehicule-sources-reelles.png`

- Vue de dessus de la Polo en **3 portes** (confirmé par l'utilisateur le 15/12/2026 ; la variante 5 portes reste disponible). Chaque ouvrant porte un état : Ouvert (porte pivotée, cuivre), Fermé, Inconnu (pointillé et « ? »).
- Légendes à filet : état puis position (« Ouverte · Avant droite »).
- Légende des 5 états en bas : Ouvert, Fermé, Inconnu, Indisponible, Simulé.
- **Panneau de source** : en simulation, « États générés par le simulateur… Aucune donnée mesurée » ; en sources réelles, « Indisponible » avec l'explication (l'OBD-II ne transmet pas ces états ; une piste reste à vérifier).
- Résumé : témoin moteur, nombre de codes défaut ; liens vers Diagnostic et Trajets.

## 5. Diagnostic — `mockups/05-diagnostic.png`

- **Liaison** : adaptateur, protocole (« ISO 9141-2 (hypothèse) »), mention « lecture seule », bouton Reconnecter / Rechercher.
- **Tableau** : mesure et PID, valeur et unité, source, âge. Il montre les états :
  - frais ;
  - ancien (ligne atténuée, âge ambre) ;
  - non supporté ;
  - réponse invalide (rouge, pictogramme).
- **Codes défaut (mode 03)** : nombre en grand, puis la note « Lecture seule : effacement (mode 04) et écriture exclus de cette version ». Pas de bouton d'effacement.

## 6. Trajets — `mockups/06-trajets.png`

- Liste à gauche (76 px par trajet). Sélection : fond `surface` et trait cuivre. Un trajet simulé porte l'étiquette « Simulé », car la liste mélange les provenances.
- Détail : tracé cuivre sur une grille graphite, **sans fond de carte** (hors ligne, aucune tuile tierce) ; départ en anneau, arrivée en point cuivre.
- Statistiques : distance, durée, moyenne, maximum.
- « Positions GPS stockées sur l'appareil uniquement » ; export GPX local.

## 7. Applications — `mockups/07-applications.png`

- 8 raccourcis configurables (pas un lanceur générique) :
  - Waze, Téléphone, Musique, Projection smartphone (atténuée si non détectée), Réglages autoradio ;
  - et les écrans Polo OS Trajets, Diagnostic, Réglages.
- Flèche ↗ sur les applications externes. Lancement par intent (D-02) ; dans la maquette, un message explique ce qui se passerait.
- Lien vers l'écran partagé, avec la mention « mode à valider sur l'autoradio ».

## 8. Écran partagé (mode C) — `mockups/08-ecran-partage.png`

- Gauche (676 px) : fenêtre Android de Waze. Polo OS n'y dessine rien ; la maquette montre seulement la zone et l'avertissement.
- Droite : colonne compacte. Barre d'état réduite, vitesse 120 px, régime et refroidissement, puis trois boutons : Téléphone, Musique, Accueil.
- Faisabilité **non établie** (D-04, P-02).

## 9. Réglages — `mockups/09-reglages.png`

- Navigation de sections à gauche : Unités, Connexions, Affichage, Animations, Diagnostic, Système.
- Panneau Animations présenté :
  - démarrage Complète / Courte / Aucune ;
  - réduire les animations (suit aussi Android) ;
  - ne pas rejouer au retour d'une application ;
  - durée des transitions.

## 10. Jetons — `mockups/10-jetons.png`

Planche de contrôle : couleurs et contrastes calculés en direct, échelle typographique, vocabulaire des états, boutons.

## Arbitrages présentés pour validation

| Sujet | Choix de la maquette | Alternative | Raison |
|---|---|---|---|
| Navigation | Dock inférieur en 3 groupes | Rail latéral (actuel) | Largeur libre pour la composition asymétrique ; applications externes clairement séparées |
| Voiture | Profil vectoriel | Rendu 3D précalculé | Aucun modèle 3D sous licence à ce jour ; le vectoriel est léger et net à toute résolution |
| Accueil | Heure, contexte et voiture | Tuiles d'accès | Le brief demande une présence de la Polo et refuse le tableau de bord générique |
| Simulation | Un indicateur global | Badge par valeur | Brief : éviter les badges répétés ; la provenance détaillée reste dans Diagnostic |
| Applications | Pictogrammes neutres | Logos | Pas de logos tiers dans le dépôt ; icônes réelles lues sur l'appareil |
