# Design system — Polo OS « Dynamic Premium / Copper Edition »

*Version maquette, 13/12/2026. Source unique des valeurs : `mockup/tokens.ts`, à reporter dans `src/ui/theme/tokens.ts` lors de l'intégration (D-09). L'ancien système « OEM Premium » est archivé : `archive/DESIGN_SYSTEM_v0_oem.md`. Toutes les valeurs restent à vérifier sur l'écran réel de l'autoradio (luminosité, angle de vue, reflets).*

Planche visuelle : `mockups/10-jetons.png` (ou `npm run mockup:dev`, onglet « Jetons »).

## 1. Principes

1. **La voiture d'abord.** Une seule information domine chaque zone ; la Polo est présente sans décorer.
2. **Héritage analogique, précision numérique.** Graduations, filets fins, lumière chaude localisée ; chiffres larges en Inter, unités séparées des valeurs.
3. **Le cuivre se mérite.** Il signale l'action principale, l'élément actif, la navigation importante et les détails du véhicule. Il n'habille jamais tout un écran.
4. **La vérité des données.** Chaque valeur a un état (§6). Le simulé n'est jamais présenté comme réel.
5. **Moins de contenants.** Des filets et de l'espace plutôt que des cartes ; jamais de carte dans une carte.

## 2. Couleurs

### 2.1 Palette

| Jeton | Valeur | Origine | Usage |
|---|---|---|---|
| `background` | `#090B0F` | Brief | Fond de l'application |
| `surface` | `#12161C` | Brief | Zones groupées (tuiles, ligne sélectionnée, segment) |
| `surfaceElevated` | `#191F27` | Brief | Boutons secondaires, éléments au-dessus d'une surface, toast |
| `border` | `#2B323B` | Brief | Séparateurs verticaux du dock, fins de graduation, bordures **rares** |
| `hairline` | `rgba(255,255,255,0.06)` | Ajout | Filets entre lignes de contenu |
| `copper` | `#B8734B` | Brief | Fond du bouton principal, indicateurs actifs (traits de 2–3 px) |
| `copperLight` | `#D69A70` | Brief | Texte ou icône cuivre (élément actif), filet de lumière, valeurs « ouvert » |
| `copperMuted` | `#754B35` | Brief | Décor uniquement (début de dégradé, filet de note) — **jamais pour du texte** |
| `textPrimary` | `#F2F3F5` | Brief | Texte et valeurs |
| `textSecondary` | `#A8AFB8` | Brief | Texte d'appui, valeurs anciennes |
| `textTertiary` | `#7D858F` | Ajout | Étiquettes en capitales, légendes, unités discrètes |
| `success` | `#5DBE8A` | Ajout | Source réelle et fraîche (pastille), état sain |
| `warning` | `#E3B341` | Ajout | Valeur ancienne, réserve, avertissement |
| `error` | `#EC5F55` | Ajout | Erreur, alerte critique |
| `info` | `#8DB4D9` | Ajout | Bleu fonctionnel secondaire : information neutre uniquement |
| `simulated` | `#A994E8` | Ajout | **Réservé** à l'indicateur de simulation |
| `textOnCopper` | `#090B0F` | Ajout | Texte sur fond cuivre |

### 2.2 Contrastes calculés (formule WCAG 2.x)

| Couleur | sur `background` | sur `surface` | sur `surfaceElevated` |
|---|---|---|---|
| `textPrimary` | 17,74 | 16,34 | 14,93 |
| `textSecondary` | 8,90 | 8,20 | 7,49 |
| `textTertiary` | 5,27 | 4,86 | 4,44 |
| `copper` | 5,24 | 4,83 | 4,41 |
| `copperLight` | 8,17 | 7,53 | 6,88 |
| `copperMuted` | 2,64 | 2,43 | 2,22 |
| `success` | 8,63 | 7,95 | 7,26 |
| `warning` | 10,12 | 9,32 | 8,52 |
| `error` | 5,94 | 5,47 | 5,00 |
| `info` | 9,06 | 8,35 | 7,63 |
| `simulated` | 7,58 | 6,99 | 6,39 |
| `border` | 1,52 | 1,40 | 1,28 |

Paires sur fond cuivre : `background` sur `copper` **5,24**, `background` sur `copperLight` 8,17, blanc sur `copper` **3,38**.

**Règles qui en découlent**

- Le bouton principal porte un **texte sombre** sur cuivre (5,24:1), jamais du blanc (3,38:1, insuffisant).
- Le texte cuivre utilise `copperLight` (≥ 6,88:1), pas `copper`.
- `textTertiary` est réservé aux petits libellés sur `background` ou `surface` (≥ 4,86:1). Sur `surfaceElevated` (4,44:1), il ne sert qu'aux textes ≥ 18 px ou en graisse 600 et plus.
- `copperMuted` et `border` ne portent jamais d'information seuls.

### 2.3 Distinctions obligatoires

- **Critique ≠ cuivre** : l'erreur est rouge `#EC5F55`, toujours accompagnée d'un pictogramme triangle et d'un texte. Le cuivre ne signale jamais une alerte.
- **Simulation ≠ tout le reste** : le violet n'est utilisé que pour l'indicateur et l'étiquette « Simulé ».
- **Bleu** : uniquement `info`, jamais pour la navigation ou l'élément actif.

## 3. Typographie

**Police** : Inter, version variable, licence SIL Open Font License 1.1, embarquée hors ligne (`@fontsource-variable/inter`). Chiffres tabulaires (`tabular-nums`) pour toutes les valeurs.

| Style | Taille / graisse | Interlettrage | Usage |
|---|---|---|---|
| `hero` | 200 / 200 | −0,05 em | Vitesse en Conduite |
| `display` | 96 / 250 (Accueil : 112 / 200) | −0,035 em | Heure |
| `metric` | 40 / 300 (petit : 28) | −0,02 em | Valeurs secondaires |
| `title` | 26 / 500 | −0,01 em | Titres de panneau |
| `body` | 18 / 400 | 0 | Texte courant, libellés de bouton (600) |
| `label` | 15 / 500 | 0 | Unités, lignes de tableau |
| `caption` | 13,5 / 400 | 0 | Légendes, provenance, âge |
| `overline` | 12 / 600, capitales | +0,14 em | Étiquettes de rubrique — **avec parcimonie** |

Règles :

- Unité toujours séparée et plus discrète que la valeur (`label`, `textSecondary`).
- Pas de texte de contenu sous 13,5 px. Le 12 px est réservé aux capitales espacées.
- Les capitales espacées étiquettent une valeur ; elles ne forment jamais de phrase.

## 4. Espacement, formes, gabarit

| Jeton | Valeurs |
|---|---|
| Espacement | 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px |
| Rayons | 8 (petit), 14 (boutons, tuiles, carte du trajet), 20 (grand, rare), pilule |
| Cibles tactiles | **64 px minimum**, 76 px pour l'action principale d'un écran |
| Gabarit de référence | 1024 × 600 (paysage) : barre d'état 44 px, dock 84 px, marge latérale 40 px |

Formes : rayons modérés et constants. Les séparations se font par **filets** (`hairline`) et par alignement. Une surface (`surface`) ne regroupe que des éléments réellement liés (tuile d'application, ligne sélectionnée).

## 5. Pictogrammes

Dessinés pour Polo OS (`mockup/ui/icons.tsx`) : grille 24, trait 1,75 px, extrémités arrondies, sans remplissage. Pas d'icônes de marques. Les applications externes affichent leur **icône réelle** lue sur l'appareil (greffon `AppLauncher`, D-02). Dans la maquette, des pictogrammes neutres les remplacent.

## 6. États des données (D-10)

| État | Valeur | Annotation |
|---|---|---|
| Réel, frais | `textPrimary` | Provenance sur une ligne discrète (« GPS de l'autoradio · ±4 m · il y a 0,3 s ») ; pastille `success` |
| Réel, ancien | `textSecondary` | Âge en `warning` (« il y a 14 s ») |
| Simulé | `textPrimary` | **Un seul** indicateur « SIMULATION » au centre de la barre d'état ; icône de liaison en violet ; « Simulé » dans la colonne Source de Diagnostic ; étiquette par élément seulement dans les listes mixtes (Trajets) |
| Indisponible | « — » en `textTertiary` | Raison en légende (« OBD non connecté », « Non supporté ») |
| Erreur | « — » | Pictogramme triangle et raison en `error` (« Réponse invalide ») |

États des ouvrants (vue de dessus, D-07) :

| État | Représentation |
|---|---|
| Ouvert | Porte pivotée, trait `copperLight` épais avec un halo cuivre très léger, libellé `copperLight` |
| Fermé | Trait gris `#56606B` sur l'arête |
| Inconnu | Trait pointillé `textTertiary` et « ? » |
| Indisponible | Vue entière atténuée (opacité 0,45), message expliquant l'absence de source |
| Simulé | Indicateur global de la barre d'état + source « Simulation » dans le panneau |

## 7. Composants

| Composant | Spécification |
|---|---|
| Barre d'état (44 px) | À gauche, le titre de l'écran en capitales espacées (Accueil : « POLO OS »). Au centre, l'indicateur « Simulation » si actif. À droite, les icônes GPS et OBD (secondaire = actif, tertiaire atténué = absent, violet = simulé), puis l'heure (masquée sur l'Accueil, qui l'affiche en grand). |
| Dock (84 px) | 7 entrées en 3 groupes séparés par un filet vertical `border`. Icône 26 px et libellé 13,5 px. Actif : trait cuivre de 2 × 32 px en haut, icône `copperLight`, libellé `textPrimary`. Applications externes : flèche ↗ de 12 px après le libellé. |
| Bouton principal | Fond `copper` avec léger dégradé vertical et reflet interne de 1 px ; texte `textOnCopper` 18/600 ; 76 px de haut. **Un seul par écran.** |
| Bouton secondaire | Fond `surfaceElevated`, texte `textPrimary`, 64 px (48 px en version compacte, hors conduite). |
| Bouton discret | Texte `textSecondary`, sans fond. |
| Valeur (`Metric`) | Étiquette en capitales, valeur `metric`, unité, note d'état ; filet bas. |
| Échelle graduée | Graduation tous les 10, libellé tous les 20 ; remplissage cuivre (`copperMuted` vers `copper`) jusqu'à la valeur, aiguille `textPrimary` de 2 px. |
| Ligne d'horizon | Filet cuivre estompé aux extrémités, graduations fines (16 px) et majeures (80 px) masquées en dégradé. Signature de l'Accueil et du démarrage. |
| Légende à filet | Libellé d'état et position, relié à l'élément par un filet `border` de 1 px. |
| Tableau (Diagnostic) | Lignes de 37 px, filets, valeurs alignées à droite en chiffres tabulaires, colonnes Source et Âge en légende. |
| Ligne de liste | 76 px ; sélection = fond `surface` et trait cuivre de 3 px à gauche. |
| Tuile d'application | `surface`, rayon 14, 148 px ; pictogramme dans un disque `surfaceElevated` ; nom 18/500, rôle en légende ; atténuée si absente. |
| Interrupteur | Cible 76 × 64 ; piste 60 × 34 (`border`, ou `copper` si activé). |
| Sélecteur segmenté | Fond `surface` ; segment actif `surfaceElevated` avec texte `copperLight` et trait cuivre bas de 2 px. |
| Toast | `surfaceElevated`, rayon 12, au-dessus du dock, 2,6 s. |

## 8. Lumière et matières

- **Une** source chaude localisée par écran au maximum : flaque cuivre sous la voiture (Accueil), halo d'une porte ouverte (Véhicule).
- Reflets métalliques **sur la voiture uniquement** : filet de lumière cuivre le long du capot et du pavillon, reflet d'épaule, balayage lumineux au démarrage.
- Pas de flou d'arrière-plan, pas de verre dépoli, pas d'ombre portée sur les éléments d'interface (le toast excepté).

## 9. Ce que le système interdit

- Le cuivre sur tous les boutons, textes ou bordures.
- Plusieurs boutons principaux dans un écran.
- Les badges « SIM » répétés sur chaque valeur.
- Un zéro affiché à la place d'une donnée absente.
- Une couleur d'alerte sans texte ni pictogramme.
- Des cartes imbriquées ou une bordure autour de chaque élément.
