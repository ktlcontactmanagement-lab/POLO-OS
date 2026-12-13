# Design system — Direction artistique A « OEM Premium »

**Statut : version initiale, provisoire.** La direction artistique est fixée (OEM Premium). Palette, police et logo ne le sont **pas** : ils seront ajustés après la phase de références (`REFERENCE_BRIEF.md`). Toute valeur vit dans un seul fichier : `src/ui/theme/tokens.ts`.

## 1. Principes

1. **Lisible d'un coup d'œil** : une information principale par carte, chiffres grands, libellés courts.
2. **Sobre** : surfaces sombres et calmes, un seul accent froid, aucune décoration (pas de dégradé décoratif, pas d'effet verre, pas de 3D).
3. **Tactile en roulant** : cibles d'au moins 64 px, 76 px pour les actions principales, espacement généreux.
4. **Honnête** : une donnée absente s'affiche « – – » avec sa raison ; le simulé a sa propre couleur ; l'état de chaque source est visible en permanence.
5. **Calme** : animations courtes (120–320 ms), aucune animation permanente, toutes désactivables.

## 2. Couleurs (provisoires)

Rapports de contraste **calculés** sur la surface des cartes (`surface1`), vérifiés par `tests/design-tokens.test.ts`.

| Rôle | Sombre | Contraste | Clair | Contraste | Usage |
|---|---|---|---|---|---|
| `bg` | `#0A0B0D` | — | `#ECEEF1` | — | Fond d'écran |
| `surface1` | `#121417` | — | `#FFFFFF` | — | Cartes |
| `textPrimary` | `#F1F3F5` | 16,6 | `#0E1114` | 18,9 | Valeurs, titres |
| `textSecondary` | `#A6ACB4` | 8,1 | `#4A515B` | 8,0 | Libellés |
| `textTertiary` | `#7C838D` | 4,8 | `#6A717B` | 4,9 | Unités, mentions |
| `accent` | `#8FB8DE` | 8,9 | `#2D6AA3` | 5,7 | Action principale, sélection |
| `positive` | `#62C394` | 8,6 | `#1D7A4C` | 5,3 | Connecté, OK |
| `warning` | `#E2B54A` | 9,6 | `#8A5A00` | 5,9 | Dégradé, attention |
| `critical` | `#EE6E62` | 6,2 | `#B3261E` | 6,5 | Erreur, alerte critique |
| `simulated` | `#B9A2F2` | 8,4 | `#6A48C2` | 6,3 | **Réservé** aux données simulées |
| `textOnAccent` sur `accent` | | 9,4 | | 5,7 | Texte des boutons principaux |

Règles :
- Le violet `simulated` n'est **jamais** utilisé pour autre chose.
- Un état n'est jamais porté par la couleur seule : pastille + texte (« Connecté », « Erreur »).
- Thème sombre par défaut (usage nocturne, moins d'éblouissement) ; clair et « auto » disponibles.

## 3. Typographie (provisoire)

Pile système : **Roboto** (présente sur Android), puis Inter, Segoe UI, polices système. La police définitive devra avoir une licence compatible avec l'embarquement hors ligne (voir `references/LICENSES.md`).

| Style | Taille (px) | Graisse | Usage |
|---|---|---|---|
| `display` | 88 | 200 | Horloge d'accueil |
| `hero` | 68 | 300 | Vitesse |
| `metric` | 34 | 400 | Valeurs des tuiles |
| `title` | 24 | 500 | Titres d'écran |
| `subtitle` | 19 | 500 | Titres de section |
| `body` | 17 | 400 | Texte courant |
| `label` | 15 | 500 | Libellés, boutons |
| `caption` | 13,5 | 400 | Mentions secondaires |
| `overline` | 12,5 | 600, capitales, espacé | En-têtes de cartes |

Chiffres tabulaires (`font-variant-numeric: tabular-nums`, classe `.p-num`) pour les valeurs qui changent, afin qu'elles ne « sautent » pas.

## 4. Espacement, rayons, mise en page

- Espacements (base 4) : 4, 8, 12, 16, 24, 32, 48 px.
- Rayons : 10, 16, 22 px ; pilule pour les badges.
- Mise en page de référence **1024 × 600** (hypothèse à confirmer) : barre d'état 52 px, rail de navigation 104 px à gauche (côté conducteur pour une conduite à gauche), marges 24 px, gouttières 16 px. Testée aussi en 1280 × 720.
- Échelle d'interface réglable : 90 %, 100 %, 110 %, 125 % (toutes les tailles sont en `rem`).

## 5. Interaction

| Élément | Règle |
|---|---|
| Cible tactile minimale | 64 × 64 px (vérifiée automatiquement par les tests de bout en bout sur chaque écran) |
| Action principale | 76 px de haut |
| Retour tactile | Changement de fond immédiat à l'appui, pas d'effet d'ondulation |
| Focus clavier | Contour visible `focus` (utile avec les commandes au volant si elles émulent des touches — à vérifier) |
| Actions destructrices | Toujours confirmées dans une boîte de dialogue explicite (« Supprimer tout l'historique ? ») |

## 6. Mouvement

| Durée | Valeur | Usage |
|---|---|---|
| `fast` | 120 ms | Appui, survol |
| `base` | 200 ms | Apparition d'élément |
| `slow` | 320 ms | Changement d'écran |
| `boot` | 1 400 ms | Animation de démarrage (complète ; « courte » ou « aucune » au choix) |

Toutes les durées passent à 0 avec *Réduire les animations* ou la préférence système `prefers-reduced-motion`.

## 7. Composants

Définis dans `src/ui/components/primitives.tsx` :

| Composant | Rôle |
|---|---|
| `Button` | Primaire / secondaire / discret / danger ; tailles md (64 px) et lg (76 px) |
| `Card` | Conteneur avec en-tête (icône + titre en capitales) |
| `StatusPill`, `StatusDot` | État d'une source : pastille colorée + libellé |
| `ProvenanceBadge` | Badge « SIM » / « EST. » (ou « Simulation » / « Estimation » en version longue) ; rien pour une mesure |
| `SourceChip` | Origine d'une valeur (GPS, calculateur) |
| `ValueTile` | Valeur + unité + source + âge ; état « indisponible » avec raison |
| `Segmented`, `Toggle`, `Stepper` | Réglages à grandes cibles |
| `Notice`, `EmptyState`, `ConfirmDialog`, `Tabs`, `KeyValue` | Messages, états vides, confirmations, onglets, listes de valeurs |

Icônes : jeu original dessiné pour Polo OS (grille 24, trait 1,75), `src/ui/components/Icon.tsx`. Aucune icône copiée d'une interface protégée.

## 8. Marque provisoire

- Écran de démarrage : mot-symbole « POLO OS » en capitales espacées, graisse légère.
- Icône d'application : cadran ouvert et aiguille (formes géométriques simples, `android/.../ic_launcher_foreground.xml` et `public/favicon.svg`).
- **Ni l'un ni l'autre n'est définitif.** Aucun logo ni élément graphique de constructeur automobile n'est utilisé.

## 9. Évolution

1. Collecter et annoter des références (`references/`).
2. Consigner chaque choix dans `references/DECISIONS.md`.
3. Modifier `tokens.ts` ; les tests de contraste doivent rester verts.
4. Mettre à jour ce document.
