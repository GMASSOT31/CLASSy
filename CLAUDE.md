# CLASSY — guide de l'agent

Application web (PWA) pour les écoles primaires : SMS aux familles, programmation, prise de rendez-vous autonome. Prototype gratuit sur Cloudflare, conçu pour devenir un SaaS multi-écoles.

Trois priorités, dans cet ordre : **zéro friction**, **élégance visuelle**, **coût nul**.

## État du projet

Phase en cours et tâches restantes : `PROJECT_STATUS.md` (le lire en premier ; le créer en phase 1 s'il n'existe pas).
Le dépôt contient pour l'instant une **démo sans serveur** (voir `PROJECT_STATUS.md`). Le développement réel (phase 1) ne commence qu'après validation des décisions V1 à V7 de `DEVELOPMENT_PLAN.md` §1.

## Quel document lire

Ne pas relire le cahier des charges : il est entièrement traduit dans ces fichiers. N'ouvrir que la section utile.

| Besoin | Fichier |
|---|---|
| Quoi faire maintenant, critères de fin | `DEVELOPMENT_PLAN.md` (phase en cours seulement) |
| Schéma, crédits, moteur SMS, réservation, dates | `ARCHITECTURE.md` (§7 à §11) |
| Écran, composant, texte d'interface | `DESIGN_SYSTEM.md` |
| Auth, routes, journaux, secrets, RGPD | `SECURITY.md` |
| Nouveau service, quota, dépense | `COSTS.md` |

## Règles absolues

1. **Aucune dépense, aucun service payant, aucun nouveau service externe** sans accord écrit de l'utilisateur.
2. **Simulation par défaut.** Aucun appel à OVH hors de `OvhSmsProvider`, et jamais depuis `dev` ou les tests.
3. **Isolation des écoles** : `schoolId` vient de la session, jamais du navigateur. Chaque fonction de repository reçoit `scope` et filtre sur `school_id`. Toute nouvelle route entre dans le test d'isolation.
4. **SQL uniquement dans `src/worker/repos/`.**
5. **Atomicité par contraintes** : crédits, réservations et campagnes passent par un `db.batch()` protégé par `CHECK` ou index unique. Jamais de « lire puis écrire ».
6. **Jamais de renvoi automatique d'un SMS dont l'envoi est incertain** → `needs_review`.
7. **Registre des crédits en ajout seul.**
8. **Aucune donnée personnelle** dans les journaux, les URL, les messages d'erreur, les tests ou le cache hors connexion. Données fictives uniquement.
9. **Aucun secret** dans le code, le dépôt ou le bundle.
10. **Aucune cryptographie maison** : `@simplewebauthn` et WebCrypto standard seulement.
11. **Dates** : stockage en millisecondes UTC, calculs en date locale `Europe/Paris`.
12. **Design** : aucune couleur, taille ou ombre en dur ; uniquement les tokens et les composants de `src/web/ui/`. Un seul bouton principal par écran. Interface en français, vouvoiement.
13. **Périmètre** : ne rien ajouter qui ne figure pas dans la phase en cours. Pas de dépendance hors de la liste de `ARCHITECTURE.md` §3 sans justification.

## Limites du plan gratuit à garder en tête

10 ms de CPU par requête · 50 sous-requêtes par invocation · 100 paramètres par requête SQL · requêtes D1 par invocation limitées → insertion en masse par `json_each(?)`, aucune requête dans une boucle, tout filtre indexé, analyse des fichiers dans le navigateur.

## Commandes (disponibles à partir de la phase 1)

```
npm run dev          # Vite + Worker local (D1 local)
npm test             # Vitest : unitaires et intégration
npm run test:e2e     # Playwright
npm run check        # types + lint
npm run db:migrate   # migrations D1 locales
npm run deploy:dev   # déploiement de l'environnement dev
```
Le déploiement `prod` est déclenché manuellement par l'utilisateur.

## Méthode de travail

1. Lire `PROJECT_STATUS.md`, puis la phase en cours du plan.
2. Lire uniquement les fichiers concernés (chercher avant d'ouvrir ; ne pas parcourir tout le dépôt).
3. Écrire d'abord la logique pure dans `src/shared/` avec ses tests, puis repository, service, route, écran.
4. Vérifier : `npm run check`, `npm test`, regard à 375 px pour tout écran.
5. Mettre à jour `PROJECT_STATUS.md`. Ne modifier les documents de référence que si une décision change.
6. Un commit par sujet, message explicite en français.

Demander une validation humaine uniquement pour : une dépense, un changement de périmètre, un traitement de données personnelles réelles, un risque significatif, le passage en mode réel. Pour le reste, choisir l'option la plus simple, la plus sûre, la moins coûteuse et la plus réversible, et la noter dans `PROJECT_STATUS.md`.

## Choix du modèle

Un modèle économe suffit pour l'essentiel. Demander une relecture par un modèle supérieur pour : `services/credits`, `services/smsEngine`, `services/booking`, `services/auth` et toute migration qui modifie une contrainte.
