# Formats de données

Formats **stables, versionnés et documentés**. Les identifiants sont des UUID v4 générés sur l'appareil et conservés à l'export : ils permettent l'import sans doublon et, plus tard, une éventuelle intégration externe — sans qu'aucune ne soit développée aujourd'hui.

Code de référence : `src/modules/trips/model.ts`, `src/modules/trips/exchange.ts`, `src/modules/storage/indexedDb.ts`, `src/core/settings.ts`.

## 1. Trajet — schéma `polo-os.trip/1`

| Champ | Type | Description |
|---|---|---|
| `id` | UUID v4 | Identifiant stable |
| `schema` | `"polo-os.trip/1"` | Version du schéma |
| `status` | `recording` \| `completed` \| `interrupted` | `interrupted` : fermeture inopinée, trajet clos à la relance |
| `provenance` | `measured` \| `simulated` | **Jamais de mélange** au sein d'un trajet |
| `locationSourceId` | texte | `device-geolocation`, `nmea-serial`, `simulated-route` |
| `startedAt`, `endedAt`, `lastFixAt` | epoch ms (UTC) | `endedAt` nul tant que le trajet est en cours |
| `timezoneOffsetMin` | entier | Décalage local au départ (convention `Date#getTimezoneOffset`) |
| `distance.measuredM` | mètres | Somme des segments entre positions valides consécutives |
| `distance.estimatedGapM` | mètres | Segments franchissant une coupure de réception > 30 s (ligne droite : **estimation**) |
| `movingTimeMs` | ms | Temps au-dessus de 3 km/h |
| `maxSpeedKmh` | km/h \| null | Vitesse maximale observée |
| `fixCount`, `storedPointCount` | entiers | Positions acceptées / points enregistrés |
| `trackStored` | booléen | Faux si l'enregistrement du tracé était désactivé |
| `start`, `end` | `{lat, lon, timestamp}` \| null | Extrémités |
| `endReason` | `manual` \| `auto-stop` \| `source-changed` \| `recovered` \| `recording-disabled` \| null | Raison de clôture |
| `createdAt`, `updatedAt` | epoch ms | |

## 2. Point de tracé

| Champ | Type | Description |
|---|---|---|
| `tripId` | UUID | Trajet parent (absent dans l'export, implicite) |
| `seq` | entier croissant | `(tripId, seq)` unique : un ajout en double est ignoré |
| `t` | epoch ms | Horodatage fourni par la source |
| `lat`, `lon` | degrés WGS 84 | |
| `accuracyM` | m \| null | Rayon d'incertitude annoncé |
| `speedKmh` | km/h \| null | Vitesse sol fournie par la source |
| `headingDeg`, `altitudeM` | \| null | |

## 3. Export JSON — `polo-os.trips-export` version 1

Nom de fichier : `polo-os-trajets-<AAAAMMJJ-HHMM>.json` (heure locale).

```json
{
  "format": "polo-os.trips-export",
  "version": 1,
  "exportedAt": "2026-12-13T21:40:00.000Z",
  "generator": { "name": "Polo OS", "version": "0.1.0" },
  "trips": [
    {
      "trip": { "id": "…", "schema": "polo-os.trip/1", "provenance": "measured", "…": "…" },
      "points": [ { "seq": 0, "t": 1765661000000, "lat": 45.18, "lon": 5.72, "accuracyM": 8, "speedKmh": 31, "headingDeg": 90, "altitudeM": null } ]
    }
  ]
}
```

*(Valeurs d'exemple, illustratives.)*

## 4. Import

- Accepte uniquement `format = polo-os.trips-export` et `version = 1`.
- **Déduplication par UUID** : un trajet déjà présent n'est **jamais modifié** ; il est compté comme doublon.
- Trajet invalide (champs manquants, UUID incorrect) : ignoré et compté.
- Point invalide (latitude/longitude hors bornes, champs manquants) : ignoré.
- Un trajet importé encore « en cours » devient `interrupted` (`endReason: recovered`).
- Résultat affiché : « Import : N trajet(s) ajouté(s), N doublon(s) ignoré(s), N entrée(s) invalide(s). »

## 5. Export GPX 1.1

Pour les logiciels cartographiques. Une trace (`<trk>`) par trajet ; `<name>` préfixé par `[SIMULATION]` pour un trajet simulé ; `<type>` = `measured` ou `simulated` ; `<desc>` reprend l'UUID, la provenance et la source. Le GPX n'est **pas** réimportable dans Polo OS (utiliser le JSON).

## 6. Stockage local

| Base / clé | Contenu |
|---|---|
| IndexedDB `polo-os-data`, version 1 | Magasin `trips` (clé `id`, index `byStartedAt`, `byStatus`) ; magasin `trackPoints` (clé `[tripId, seq]`, index `byTrip`) |
| `localStorage` `polo-os.settings.v1` | Réglages (schéma 1), séparés des données |

**Politique de migration** : additive uniquement. Une nouvelle version ajoute des magasins ou des index, ne supprime ni ne réécrit aucune donnée. Les réglages inconnus ou invalides sont remplacés par la valeur par défaut, champ par champ, sans effacer les autres.

## 7. Évolution des formats

Toute modification incompatible crée une nouvelle version (`polo-os.trip/2`, export `version: 2`) ; l'import continue d'accepter les versions précédentes.
