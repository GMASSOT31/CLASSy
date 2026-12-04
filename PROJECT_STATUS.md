# ÉTAT DU PROJET — CLASSY

## Étape actuelle : démo de présentation (4 décembre 2026)

Demande du porteur du projet : une démo cliquable à montrer à la directrice, avant le développement réel.

### Ce que contient la démo
- Application React statique, **sans serveur ni base** : toutes les données sont fictives et vivent dans le navigateur (`localStorage`, `src/web/demo/store.ts`).
- Écrans : connexion, accueil, envoi de message en 3 étapes, rendez-vous (modes A et B), page parent, contacts, agenda, historique, réglages.
- Aucun SMS n'est envoyé. Le bouton « Essayer en vrai depuis mon téléphone » ouvre l'application Messages de l'utilisateur avec le texte prérempli (envoi depuis son propre forfait).

### Ce qui est provisoire (à remplacer en phase 1 et suivantes)
| Élément | Dans la démo | Cible |
|---|---|---|
| Connexion | Mot de passe de démonstration vérifié dans le navigateur (`features/Login.tsx`), sans valeur de sécurité | `ARCHITECTURE.md` §6 |
| Données | `src/web/demo/store.ts` | API Hono + D1 |
| Lien de réservation | Campagne encodée dans l'URL, réservations visibles seulement sur le même appareil | Jetons en base, `ARCHITECTURE.md` §10 |
| Messages programmés | Passent en « Simulé » quand l'application est ouverte | Cron + file en base |
| Dates | Heure locale de l'appareil | UTC + `Europe/Paris` |

### Ce qui est réutilisable tel quel
`src/shared/` (segments SMS, créneaux, téléphone, avec tests), `src/web/ui/` (composants), `src/web/styles/tokens.css`, la structure des écrans.

### Mise en ligne
Worker Cloudflare « assets seuls » (`wrangler.jsonc`), plan gratuit. Voir `README.md`.

### Mise en ligne effective
https://classy.gabriel-massot31.workers.dev (Worker `classy`, variante embarquée `wrangler.inline.jsonc`, déployé depuis l'environnement « Default » qui porte le jeton Cloudflare). Republier : `npm run build && node scripts/build-inline-worker.mjs && npx wrangler deploy --config wrangler.inline.jsonc`.

### Évolutions de la démo
- Campagnes de réservation sur plusieurs jours, chaque jour avec ses propres plages (ex. midi + soir), raccourci « Mêmes horaires toute la semaine », mercredi limité au matin (`shared/booking/slots.ts`).

## Suite
1. Retour de la directrice sur la démo.
2. Validation des décisions V1 à V7 (`DEVELOPMENT_PLAN.md` §1).
3. Phase 1.

## Décisions prises sans validation (réversibles)
- Noms des tokens de couleur : `ink`, `soft`, `line`, `line-strong` (plus lisibles en classes Tailwind).
- Variables de message écrites entre crochets lisibles (`[Prénom de l'enfant]`) en attendant un éditeur à pastilles.
