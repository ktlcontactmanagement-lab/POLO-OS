# Référence : HMI conceptual design (ARUI, Dribbble)

| Champ | Valeur |
|---|---|
| Écran concerné | home (et components : dock) |
| Fichier image | **Non stocké** : droits de l'auteur, image non redistribuable |
| Source | https://dribbble.com/shots/26694722-HMI-conceptual-design (auteur affiché : ARUI) |
| Date de consultation | 2026-12-13, **d'après une capture d'écran fournie par l'utilisateur** (la page n'a pas pu être lue automatiquement) |
| Droits / licence | Propriété de l'auteur ; aucune licence de réutilisation connue |
| Ajoutée par | Demande de l'utilisateur (brief Copper) |
| Statut | Proposée (étudiée). Non validée comme modèle : inspiration uniquement |

## Description (d'après la capture)

Concept d'interface pour véhicule, fond bleu nuit très sombre façon studio. Au centre, une berline sportive argentée photoréaliste en vue 3/4 avant, posée sur une flaque de lumière. En haut à gauche : un avatar, un sélecteur de rapport « P R N D », une grande heure en chiffres fins et la date. En haut à droite : indicateurs de liaison et une seconde heure (incohérente avec la première, c'est un concept). Deux boutons ronds flottent sur la voiture (ventilation, verrouillage). En bas, un dock sans cartes : accueil, mini-lecteur multimédia (pochette, titre, progression, pause), température réglable, voiture, dégivrage, navigation, volume, grille d'applications.

## Ce que l'on retient

- La voiture comme élément principal de l'accueil, dans beaucoup d'espace négatif.
- La flaque de lumière sous la voiture : ancre visuelle simple et peu coûteuse.
- L'heure en très grands chiffres fins.
- Un dock persistant et dépouillé, sans cartes.

## Ce que l'on ne reprend pas

- Les commandes physiques (verrouillage, climatisation, dégivrage) : **interdites** dans cette version.
- Le rendu photoréaliste : il exige un modèle 3D sous licence (D-08).
- La palette bleu nuit, remplacée par le graphite et le cuivre.
- La disposition centrée et symétrique : Polo OS est volontairement asymétrique.
- Le mini-lecteur multimédia sans accès réel aux sessions multimédia.
- Le sélecteur de rapport : aucune source de données.

## Annotations

1. Hiérarchie : heure > voiture > dock. Polo OS garde l'heure et la voiture, et ajoute une colonne de contexte (véhicule, trajet, ouvrants).
2. Densité : environ 10 éléments interactifs dans le dock. Polo OS en garde 7, avec des cibles ≥ 64 px.
3. Lumière : une seule source chaude localisée, sans halo permanent autour des éléments d'interface.
