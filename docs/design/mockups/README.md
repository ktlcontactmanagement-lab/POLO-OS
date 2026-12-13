# Captures de la maquette « Copper Edition »

Captures produites par le navigateur (Chromium piloté par Playwright) depuis la maquette isolée `mockup/`, à l'échelle ×2 d'un écran de 1024 × 600. **Toutes les valeurs sont illustratives** : aucune ne provient du véhicule.

| Fichier | Écran | Scénario |
|---|---|---|
| `01-demarrage-storyboard.png` | Démarrage : 5 instants figés (0,2 · 0,9 · 1,7 · 2,5 · 3,3 s) | Simulation |
| `02-accueil.png` | Accueil | Simulation |
| `03-conduite.png` | Conduite | Simulation |
| `03b-conduite-sources-reelles.png` | Conduite | Sources réelles : GPS présent, OBD absent |
| `04-vehicule-simulation.png` | Véhicule (ouvrants) | Simulation : une porte ouverte, hayon inconnu |
| `04b-vehicule-sources-reelles.png` | Véhicule (ouvrants) | Sources réelles : états indisponibles |
| `05-diagnostic.png` | Diagnostic | Simulation |
| `06-trajets.png` | Trajets | Simulation (un trajet simulé dans la liste) |
| `07-applications.png` | Applications | — |
| `08-ecran-partage.png` | Écran partagé (mode C, faisabilité non établie) | Simulation |
| `09-reglages.png` | Réglages › Animations | Simulation |
| `10-jetons.png` | Planche de jetons | — |

Reproduire :

```bash
npm run mockup:dev
# http://localhost:5180/?frame#home             cadre seul (captures)
# http://localhost:5180/?frame&scenario=real#drive
# http://localhost:5180/?frame&at=1700#boot       démarrage figé à 1,7 s
```

Identifiants d'écran : `home`, `drive`, `vehicle`, `diagnostic`, `trips`, `apps`, `split`, `settings`, `boot`, `storyboard`, `tokens`.
