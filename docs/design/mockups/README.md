# Captures de la maquette « Copper Edition »

Captures produites par le navigateur (Chromium piloté par Playwright) depuis la maquette isolée `mockup/`, à l'échelle ×2 d'un écran de 1024 × 600. **Toutes les valeurs sont illustratives** : aucune ne provient du véhicule.

| Fichier | Écran | Scénario |
|---|---|---|
| `01-demarrage-storyboard.png` | Démarrage V1 vectoriel (**remplacé**, silhouette jugée non fidèle) : 5 instants figés | Simulation |
| `01b-demarrage-3d-storyboard.png` | Démarrage V2, **ébauche 3D en validation** : 5 instants figés (0,4 · 0,9 · 1,6 · 2,5 · 3,3 s) | Simulation |
| `02-accueil.png` | Accueil V1 vectoriel (**remplacé**) | Simulation |
| `02b-accueil-3d-photo.png` | Accueil, ébauche 3D, teinte « Photo » (bleu de la voiture photographiée) | Simulation |
| `02c-accueil-3d-graphite.png` | Accueil, ébauche 3D, teinte « Graphite » | Simulation |
| `03-conduite.png` | Conduite | Simulation |
| `03b-conduite-sources-reelles.png` | Conduite | Sources réelles : GPS présent, OBD absent |
| `04-vehicule-simulation.png` | Véhicule (ouvrants) | Simulation, vue de dessus **3 portes** (confirmé le 15/12/2026) : une porte ouverte, hayon inconnu |
| `04b-vehicule-sources-reelles.png` | Véhicule (ouvrants) | Sources réelles : états indisponibles |
| `05-diagnostic.png` | Diagnostic | Simulation |
| `06-trajets.png` | Trajets | Simulation (un trajet simulé dans la liste) |
| `07-applications.png` | Applications | — |
| `08-ecran-partage.png` | Écran partagé (mode C, faisabilité non établie) | Simulation |
| `09-reglages.png` | Réglages › Animations | Simulation |
| `10-jetons.png` | Planche de jetons | — |
| `11-modele-3d.png` | Planche « Modèle 3D » : photos sources, entrées, modèle en rotation, intégration, limites | — |

Reproduire :

```bash
npm run mockup:dev
# http://localhost:5180/?frame#home             cadre seul (captures)
# http://localhost:5180/?frame&scenario=real#drive
# http://localhost:5180/?frame&at=1700#boot       démarrage figé à 1,7 s
# http://localhost:5180/?frame&teinte=graphite#home   Polo en graphite
```

Identifiants d'écran : `home`, `drive`, `vehicle`, `diagnostic`, `trips`, `apps`, `split`, `settings`, `boot`, `storyboard`, `model3d`, `tokens`. Le modèle 3D et ses rendus sont décrits dans `../3d/README.md`.
