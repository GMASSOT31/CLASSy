# PLAN DE DÉVELOPPEMENT — CLASSY

> Chaque phase est indépendante, testable et se termine par un commit. Ne lire que la phase en cours.
> L'avancement réel est tenu dans `PROJECT_STATUS.md` (créé en phase 1).

## 1. Décisions à valider avant la phase 1

| # | Question | Recommandation | Si refusé |
|---|---|---|---|
| V1 | Authentification | Passkeys + liens d'invitation, 0 € (`ARCHITECTURE.md` §6) | Supabase Auth gratuit (mot de passe), ou Workers Paid à 5 $/mois |
| V2 | SMS de confirmation quand le parent réserve lui-même | Désactivé par défaut (la page de confirmation suffit), économise un tiers des crédits | Activé par défaut |
| V3 | Fréquence du cron | Chaque minute | Toutes les 5 minutes |
| V4 | Espace de démonstration | École jumelle en simulation | — |
| V5 | Accents dans les SMS | Proposer « Simplifier les accents » quand cela évite un second SMS | Laisser tel quel, alerte seule |
| V6 | Visibilité de la direction | Tous les contacts de son école | Uniquement ses classes |
| V7 | Adresse du prototype | Sous-domaine `workers.dev` gratuit | Achat d'un domaine (dérogation au budget) |

## 2. Actions qui reviennent au porteur du projet

| Quand | Action |
|---|---|
| Avant la phase 1 | Créer le compte Cloudflare (gratuit, sans moyen de paiement) et fournir un jeton d'API limité au déploiement |
| Phase 1 | Tester la connexion par passkey sur le téléphone et le poste de la directrice |
| Début de phase 5 | Créer le compte OVHcloud, demander la validation de l'expéditeur (pièce justificative, ~72 h) |
| Phase 6 | Autoriser l'achat du pack de 100 crédits ; fournir les numéros de test |
| Avant tout contact réel | Validation de l'institution et du DPO |

## 3. Phases

Convention : **Fait quand** = critères vérifiables ; **Tests** = numéros des scénarios du §26 du cahier des charges.

### Phase 1 — Fondations
Portée : dépôt, `wrangler.jsonc` (`dev`, `prod`), D1 avec juridiction `eu`, migration `0001` (tout le schéma de `ARCHITECTURE.md` §7), Hono, middlewares (session, tenant, CSRF, erreurs, en-têtes de sécurité, limitation de débit), passkeys, invitations, sessions, journal d'audit, squelette des repositories, intégration continue (lint, types, tests), `README.md`, `PROJECT_STATUS.md`.
Fait quand :
- `npm run dev`, `npm test` et le déploiement `dev` fonctionnent ;
- un super admin amorcé par script se connecte, invite une direction, qui invite un enseignant ;
- le test générique d'isolation passe sur toutes les routes existantes.
Tests : 17, 18, 28.

### Phase 2 — Identité et ergonomie
Portée : tokens, polices, composants de `DESIGN_SYSTEM.md` §6, galerie `/_ui`, logo, connexion, accueil, navigation mobile et ordinateur, manifeste et icônes PWA, états vides.
Fait quand : la galerie montre tous les composants dans tous leurs états ; contrôle de contraste automatisé vert ; rendu vérifié par captures à 375, 768 et 1280 px.
Tests : 29 (partiel).

### Phase 3 — Écoles et contacts
Portée : espace `/admin` (écoles, licences, invitations, crédits, interrupteur, statistiques agrégées), gestion de l'école (enseignants, classes), contacts, recherche, groupes, import CSV et Excel côté navigateur avec fichier modèle, export, suppression, création de l'école démo et de ses contacts fictifs.
Fait quand : import de 30 lignes avec erreurs et doublons signalés, sans effet sur l'existant en cas d'abandon ; recherche instantanée ; suppression d'un contact effective en cascade.
Tests : 17, 18, 27.

### Phase 4 — SMS en simulation
Portée : `shared/sms` (segments, variables, normalisation), service de crédits et registre, parcours en trois étapes, modèles, programmation simple et liée à un événement, modification, annulation, duplication, `MockSmsProvider`, moteur `processDueJobs`, cron, historique, notifications.
Fait quand : un message programmé part sans session ouverte ; l'invariant des crédits est vérifié par test ; tous les statuts de l'historique sont atteignables en simulation, y compris `needs_review`.
Tests : 1 à 7, 19, 20, 21, 22, 23.
Revue renforcée conseillée (modèle supérieur) : `services/credits`, `services/smsEngine`.

### Phase 5 — Rendez-vous
Portée : `shared/booking` (créneaux, rappels), mode A, campagnes, jetons, page parent, vérification du lien générique, réservation, modification, annulation, ICS, agenda (trois vues, filtres), partage natif et copie du lien.
Fait quand : cinquante réservations simultanées sur un même créneau donnent exactement une confirmation ; modification et annulation laissent crédits et rappels cohérents ; la page parent fonctionne sans session.
Tests : 8 à 16, 24, 26.
Revue renforcée conseillée : `services/booking`.
En parallèle : lancer la validation de l'expéditeur OVH.

### Phase 6 — SMS réel
Portée : `OvhSmsProvider`, secrets en `prod` uniquement, liste blanche, rapprochement des statuts, ajustement sur la facturation réelle, vérification des points ouverts (`ARCHITECTURE.md` §9, OVH).
Préalable : autorisation écrite de l'achat du pack.
Fait quand : cinq envois réels vers des numéros autorisés, statuts et solde OVH concordants ; l'interrupteur coupe les envois en moins d'une minute ; aucun secret dans le bundle ni dans les journaux.
Tests : 20, 22, 25, 28, 30.
Budget de test : 10 crédits au plus.

### Phase 7 — Recette
Portée : les 30 scénarios, tests sur iPhone, Android et ordinateur, audit de sécurité (`SECURITY.md` §11), relevé des quotas, performances (bundle de la page parent sous 80 ko compressés), sauvegarde et restauration testées, compte de la directrice, données de démonstration, documentation de transfert.
Fait quand : tous les critères du §28 du cahier des charges sont cochés dans `PROJECT_STATUS.md`.

## 4. Correspondance des 30 scénarios

| Scénarios | Type de test | Phase |
|---|---|---|
| 1–7, 19, 21 | Intégration (D1 local) | 4 |
| 8–16, 26 | Intégration, dont concurrence | 5 |
| 17, 18 | Intégration générique sur toutes les routes | 1, complété à chaque phase |
| 20, 22, 25 | Intégration avec fournisseur simulé défaillant, puis contrôle réel | 4, 6 |
| 23, 24 | Unitaire (`shared`) | 4, 5 |
| 27 | Intégration | 3 |
| 28 | Analyse du bundle (recherche des noms de secrets) | 1, 6 |
| 29 | Playwright sur trois gabarits, puis manuel sur appareils | 2, 7 |
| 30 | Relevé manuel des consoles Cloudflare et OVH | 7 |

## 5. Définition de « terminé » pour toute tâche

1. Types, lint et tests verts.
2. Toute route nouvelle est couverte par le test d'isolation.
3. Aucune donnée personnelle dans les journaux ni dans les URL.
4. L'écran respecte la liste de contrôle zéro friction (`DESIGN_SYSTEM.md` §8) et a été regardé à 375 px.
5. `PROJECT_STATUS.md` mis à jour ; documents de référence modifiés seulement si une décision change.
6. Commit explicite, un sujet par commit.

## 6. Hors périmètre du prototype

Paiement, facturation, devis, Chorus Pro, synchronisation d'agendas, application en magasin, e-mails transactionnels, réponses aux SMS, statistiques comportementales, intelligence artificielle. Seules leurs fondations existent (licences, registre, paramètres en base).
