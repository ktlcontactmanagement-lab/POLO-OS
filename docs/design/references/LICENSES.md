# Droits des éléments graphiques

| Élément | Origine | Licence / statut | Embarqué dans l'application ? |
|---|---|---|---|
| Icônes de l'interface (`src/ui/components/Icon.tsx`) | Dessinées pour Polo OS | Propriété du projet | Oui |
| Icône d'application et mot-symbole provisoires | Dessinés pour Polo OS | Propriété du projet | Oui |
| Police (application 0.2.0) | Aucune police embarquée : police système de l'appareil (Roboto sur Android) | Fournie par le système | Non |
| Police Inter (maquette Copper) | Paquet npm `@fontsource-variable/inter` 5.3.2 (Inter, Rasmus Andersson) | **SIL Open Font License 1.1** : usage, embarquement et redistribution hors ligne autorisés, police non vendue seule | Maquette uniquement pour l'instant ; dans l'application après validation |
| Dessins de la Polo (`mockup/car/`) | Dessinés pour Polo OS à partir des dimensions publiées ; aucun logo de marque | Propriété du projet | Maquette uniquement pour l'instant |
| Pictogrammes de la maquette (`mockup/ui/icons.tsx`) | Dessinés pour Polo OS ; aucun logo d'application tierce | Propriété du projet | Maquette uniquement pour l'instant |
| Références visuelles | ARUI (Dribbble) étudiée d'après une capture de l'utilisateur, **non stockée** | Droits de l'auteur | Jamais embarquées |

Avant d'embarquer une police ou une ressource tierce : vérifier que sa licence autorise l'usage dans une application et la redistribution hors ligne (par exemple SIL Open Font License pour une police), et l'ajouter ici.
