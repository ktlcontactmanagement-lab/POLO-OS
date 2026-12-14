# Règles d'animation — Polo OS « Copper Edition »

*Les durées ci-dessous sont celles de la maquette (`mockup/styles.css`, `mockup/screens/Boot.tsx`). Aucune performance n'a encore été mesurée sur l'autoradio : la fluidité est un **objectif à vérifier** (`POC_PLAN.md`, P-08), pas un acquis.*

## 1. Principes

1. **Le mouvement explique, il ne décore pas** : une transition dit d'où vient l'écran et où l'on va.
2. **Rien ne bouge en conduite** sans raison : pas d'animation en boucle, pas de pulsation, pas de halo animé.
3. **Toujours interruptible** : un toucher termine l'animation et rend la main.
4. **Seuls l'opacité et les transformations** (translation, échelle) sont animés en dehors du démarrage. Pas d'animation de dimensions, de marges, d'interlettrage ni de flou : ils recalculent la mise en page ou coûtent cher au processeur graphique.
5. **Réduction des animations** : le réglage de Polo OS **et** celui d'Android (`prefers-reduced-motion`) sont respectés.

## 2. Durées et courbes

| Jeton | Durée | Usage |
|---|---|---|
| `fast` | 140 ms | Retour tactile (pression), changement de couleur |
| `base` | 220 ms | Changement d'écran (fondu + translation ≤ 12 px), toast, interrupteur |
| `slow` | 360 ms | Panneau qui s'ouvre, changement de mode |

Courbes : `cubic-bezier(0.2, 0, 0, 1)` (standard), `cubic-bezier(0, 0, 0.2, 1)` (entrée). Aucun rebond.

## 3. Séquence de démarrage

### 3.1 V2 pré-rendue (ébauche v1, en validation — maquette)

Modèle 3D de la Polo 9N généré à partir de photos (`docs/design/3d/README.md`). Le total reste de 3,6 s.

| Temps | Élément | Technique | Coût attendu |
|---|---|---|---|
| 0,0–2,8 s | Vidéo pré-rendue : noir, contre-jour cuivre sur le toit (0–0,7 s), montée de la lumière et rotation de 26° vers le 3/4 avant (0,4–1,9 s), pose tenue | `<video>` H.264, 1520 × 606, 30 i/s, ~0,3 Mo | Décodage matériel attendu (**P-08**) |
| 0,3–0,95 s | Ligne d'horizon cuivre qui s'étire | `transform: scaleX` | Faible |
| 2,0–3,1 s | Mot « POLO OS » | `opacity`, `transform` | Faible |
| 2,7–3,3 s | La Polo rejoint sa place sur l'Accueil : la dernière image de la vidéo est identique à l'image fixe de l'Accueil | `transform: translate + scale` | Faible |
| 3,2–3,6 s | Le voile se retire | `opacity` | Faible |

Captures figées : `mockups/01b-demarrage-3d-storyboard.png` (0,4 · 0,9 · 1,6 · 2,5 · 3,3 s). Elles sont obtenues en positionnant la vidéo sur l'instant voulu, sans retouche. Les règles ci-dessous (durée, interruption, lancement à froid seulement, réduction des animations, pas de son) s'appliquent sans changement. Avec la réduction des animations, l'image fixe s'affiche en fondu.

### 3.2 V1 vectorielle (remplacée dans la maquette, conservée pour mémoire)

| Temps | Élément | Propriété animée | Coût attendu |
|---|---|---|---|
| 0,0–0,3 s | Noir | — | Nul |
| 0,3–0,95 s | Ligne d'horizon cuivre qui s'étire depuis le centre | `transform: scaleX` | Faible |
| 0,4–1,5 s | Tracé de la silhouette | `stroke-dashoffset` (avec `pathLength=1`) | **À mesurer** : redessine le chemin SVG à chaque image |
| 0,9–1,7 s | Tracé du vitrage et des roues | `stroke-dashoffset` | À mesurer |
| 1,5–2,2 s | Carrosserie éclairée, flaque de lumière | `opacity` | Faible |
| 1,7–2,6 s | Reflet balayant la carrosserie (masqué par la caisse) | `transform: translateX` | Faible à moyen (zone découpée) |
| 1,8–2,3 s | Le tracé s'efface | `opacity` | Faible |
| 2,0–3,1 s | Mot « POLO OS » : apparition, tenue, disparition | `opacity`, `transform: translateY` | Faible |
| 2,7–3,3 s | La Polo rejoint sa place sur l'Accueil (élément partagé) | `transform: translate + scale` | Faible |
| 3,2–3,6 s | Le voile se retire, l'Accueil est utilisable | `opacity` | Faible |

Captures figées de la séquence : `mockups/01-demarrage-storyboard.png` (0,2 · 0,9 · 1,7 · 2,5 · 3,3 s). Elles sont produites par le navigateur en figeant l'animation (`?at=` en millisecondes), sans retouche.

Règles du démarrage :

- **Durée totale 3,6 s**, dans la fourchette de 3 à 5 s du brief. Variante « courte » d'environ 1 s (fondu de la voiture et de l'Accueil) et variante « aucune » dans les Réglages.
- **Utilisable dès que prêt** : l'Accueil est rendu **sous** le voile pendant toute la séquence. Si les données ou le stockage tardent, l'Accueil affiche leurs états (« — », raisons) ; l'animation n'attend rien et ne masque aucune erreur.
- **Jouée au lancement à froid seulement**. Revenir de Waze ou d'une autre application ne la rejoue pas (réglage « Rejouer au retour d'une application », désactivé par défaut).
- Un toucher l'interrompt immédiatement.
- Réduction des animations : fondu de 0,3 s vers l'Accueil, sans tracé ni déplacement.
- **Pas de son.**

## 4. Rendu précalculé (vidéo) : paramètres

Le modèle 3D est désormais disponible sous forme d'ébauche (D-08, `docs/design/3d/README.md`). Les paramètres visés restent ceux-ci ; l'ébauche les respecte : H.264 Main, 30 i/s, 2,8 s, ~0,3 Mo, image fixe de repli.

| Paramètre | Proposition | À vérifier |
|---|---|---|
| Codec | H.264 profil Main, sans piste audio | Décodage matériel sur l'autoradio (P-08) |
| Définition | Résolution réelle de l'écran (1024 × 600 par hypothèse) | Résolution réelle |
| Cadence | 30 images/s | Fluidité de lecture dans la WebView |
| Durée | 3 à 4 s, dernière image identique à l'Accueil | — |
| Poids visé | ≤ ~1,5 Mo (fond sombre et uniforme, favorable à la compression) | Poids réel après encodage |
| Repli | Image fixe de la dernière image, puis Accueil | — |

VP9 ou AV1 sont écartés tant que le décodage matériel n'est pas confirmé sur l'appareil. Un GIF ou une suite d'images est écarté (poids et qualité).

## 5. Transitions entre écrans

*Règles cibles pour l'intégration ; la maquette change d'écran sans transition.*

- Changement d'écran par le dock : fondu croisé de 220 ms avec une translation verticale de 8 px de l'écran entrant. La barre d'état et le dock ne bougent pas.
- Accueil → Véhicule : simple fondu (pas de morphing de la voiture, trop coûteux pour un gain faible).
- Lancement d'une application externe : aucune animation propre à Polo OS ; Android gère la transition.
- Retour vers Polo OS : l'écran précédent réapparaît tel quel, sans animation d'entrée.

## 6. Micro-interactions

| Élément | Retour |
|---|---|
| Bouton | Échelle 0,98 et assombrissement en 140 ms à la pression |
| Entrée du dock | Fond très léger à la pression ; le trait cuivre de l'entrée active se déplace sans animation |
| Interrupteur | Translation du curseur en 220 ms |
| Valeur qui change | **Aucune animation** des chiffres : lecture immédiate en conduite |
| Porte qui s'ouvre (Véhicule) | Rotation de la porte en 220 ms si la donnée est réelle ; instantané en simulation rapide |

## 7. Ce qui est interdit

- Animations en boucle (pulsation, respiration, rotation permanente).
- Halos ou lueurs animés en continu.
- Flou animé, `filter` animé, `box-shadow` animée.
- Transitions de plus de 400 ms hors démarrage.
- Défilement automatique de texte.

## 8. Mesures à faire sur l'autoradio (P-08)

| Mesure | Outil | Objectif provisoire |
|---|---|---|
| Images manquées pendant le démarrage | Débogage à distance de la WebView (`chrome://inspect`), panneau Performance | < 5 % |
| Durée réelle du démarrage jusqu'à l'Accueil interactif | Horodatages dans le journal de Polo OS | ≤ 5 s à froid, application comprise |
| Coût du tracé `stroke-dashoffset` | Comparaison avec une variante en `clip-path` ou en simple fondu | Choisir la moins coûteuse si saccades |
| Mémoire de l'application | `adb shell dumpsys meminfo fr.poloos.app` | < 250 Mo |
