# Droits des éléments graphiques

| Élément | Origine | Licence / statut | Embarqué dans l'application ? |
|---|---|---|---|
| Icônes de l'interface (`src/ui/components/Icon.tsx`) | Dessinées pour Polo OS | Propriété du projet | Oui |
| Icône d'application et mot-symbole provisoires | Dessinés pour Polo OS | Propriété du projet | Oui |
| Police (application 0.2.0) | Aucune police embarquée : police système de l'appareil (Roboto sur Android) | Fournie par le système | Non |
| Police Inter (maquette Copper) | Paquet npm `@fontsource-variable/inter` 5.3.2 (Inter, Rasmus Andersson) | **SIL Open Font License 1.1** : usage, embarquement et redistribution hors ligne autorisés, police non vendue seule | Maquette uniquement pour l'instant ; dans l'application après validation |
| Dessins de la Polo (`mockup/car/`) | Dessinés pour Polo OS à partir des dimensions publiées ; aucun logo de marque | Propriété du projet | Maquette uniquement pour l'instant |
| Photos de la Polo 9N (`mockup/car/polo3d/sources/`) | Wikimedia Commons, Rudolf Stricker, 2007 : « Volkswagen Polo front / side / rear.jpg » | **Domaine public** (`PD-self`) | Maquette uniquement (planche « Modèle 3D ») |
| Modèle 3D de la Polo (`docs/design/3d/*.glb`) et ses rendus (`mockup/car/polo3d/`) | Généré par TRELLIS (Microsoft, code et poids **MIT**) à partir des photos ci-dessus, puis post-traité et rendu pour Polo OS | Photos en domaine public, générateur MIT : pas de restriction de licence identifiée sur le résultat. La **calandre porte le logo VW** (marque déposée de Volkswagen AG), hérité des photos : acceptable pour un usage personnel non commercial, à retirer en cas de diffusion | Maquette uniquement, en attente de validation |
| Outils de rendu (`tools/polo3d/`) | three.js 0.187 (**MIT**), installé localement, non versionné ; Playwright déjà présent | MIT | Jamais embarqués |
| Pictogrammes de la maquette (`mockup/ui/icons.tsx`) | Dessinés pour Polo OS ; aucun logo d'application tierce | Propriété du projet | Maquette uniquement pour l'instant |
| Références visuelles | ARUI (Dribbble) étudiée d'après une capture de l'utilisateur, **non stockée** | Droits de l'auteur | Jamais embarquées |

Avant d'embarquer une police ou une ressource tierce : vérifier que sa licence autorise l'usage dans une application et la redistribution hors ligne (par exemple SIL Open Font License pour une police), et l'ajouter ici.
