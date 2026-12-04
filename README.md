# CLASSY

Simplifier les échanges, rapprocher l’école et les familles.

État actuel : **démo de présentation** (données fictives, aucun envoi réel). Voir `PROJECT_STATUS.md`.

## Lancer en local
```
npm install
npm run dev      # http://localhost:5173
npm test         # tests de la logique partagée
npm run build    # produit dist/
```
Connexion de la démo : identifiant libre (il sert de prénom d'accueil), mot de passe `classy`.

## Mettre en ligne (Cloudflare, gratuit)
Tableau de bord Cloudflare → Workers & Pages → créer une application en important ce dépôt GitHub.
- Branche : celle à publier
- Commande de build : `npm run build`
- Commande de déploiement : `npx wrangler deploy`

Chaque nouveau commit sur la branche est ensuite publié automatiquement. Aucun moyen de paiement n'est nécessaire.

## Documents
`ARCHITECTURE.md` · `DESIGN_SYSTEM.md` · `DEVELOPMENT_PLAN.md` · `SECURITY.md` · `COSTS.md` · `CLAUDE.md`
