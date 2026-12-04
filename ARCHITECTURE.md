# ARCHITECTURE — CLASSY

> Référence technique. Lire uniquement la section utile à la tâche en cours.
> Sommaire : 1 Décisions · 2 Écarts au cahier des charges · 3 Stack · 4 Arborescence · 5 Multi-tenant · 6 Authentification · 7 Base de données · 8 Crédits · 9 Moteur SMS · 10 Moteur de réservation · 11 Dates · 12 Simulation / réel · 13 PWA · 14 Limites gratuites à respecter dans le code · 15 Évolution commerciale

## 1. Décisions structurantes

| # | Décision | Raison |
|---|---|---|
| A1 | **Un seul Worker** : API (Hono) + assets statiques (SPA React) + `scheduled` (cron) | Un déploiement, zéro CORS, quotas mutualisés |
| A2 | **D1** (SQLite), juridiction `eu`, SQL brut derrière des *repositories* | Gratuit ; les repositories sont la seule couture à réécrire pour PostgreSQL |
| A3 | **Atomicité par contraintes SQL** (`CHECK`, index uniques partiels) dans `db.batch()` | D1 n'a pas de transaction interactive ; un `batch` est transactionnel et une violation de contrainte annule tout |
| A4 | **Auth sans mot de passe : passkeys (WebAuthn) + liens d'invitation à usage unique** | Le hachage de mot de passe sérieux dépasse les 10 ms CPU du plan gratuit (voir §6) |
| A5 | **Espace de démonstration = école jumelle** `kind='demo'` | Réutilise l'isolation multi-école, aucun chemin de code spécial |
| A6 | **File SMS en base + cron chaque minute**, lots de 10 | Indépendant de l'utilisateur ; précision et débit meilleurs que 5 min, coût nul |
| A7 | **Jamais de renvoi automatique d'un envoi incertain** → statut `needs_review` | Exigence 18.2 |
| A8 | **Code métier pur dans `src/shared/`** (segments, créneaux, rappels, dates) | Même calcul côté navigateur (aperçu instantané) et serveur (autorité) ; testable sans infrastructure |
| A9 | **2 environnements étanches** : `dev` et `prod` (2 Workers, 2 bases D1) ; les secrets OVH n'existent qu'en `prod` | Un envoi réel depuis `dev` est matériellement impossible |
| A10 | Paramètres commerciaux (plafonds, quotas, licences) **en base**, jamais dans le code | §23 du cahier des charges |

## 2. Écarts et incohérences relevés dans le cahier des charges

Résolutions retenues (les points marqués **[V]** attendent une validation, voir `DEVELOPMENT_PLAN.md` §1).

1. **Mot de passe vs plan gratuit** : incompatibles en sécurité (§6). → passkeys **[V]**.
2. **100 crédits pour un mois** : une seule campagne de rendez-vous pour 25 familles avec confirmation + 2 rappels consomme 75 crédits. Le budget ne couvre pas un usage réel ; les tests techniques entament en plus l'enveloppe. → la diffusion par lien (ENT, partage natif) est le parcours par défaut, le SMS est l'option.
3. **Confirmation SMS en mode B** : le parent voit déjà une page de confirmation et peut ajouter le rendez-vous à son agenda. → SMS de confirmation **désactivé par défaut en mode B**, activé en mode A **[V]**.
4. **« 3 étapes maximum » + récapitulatif** : le récapitulatif est intégré à l'étape 3, pas un quatrième écran.
5. **Limite d'un segment vs français courant** : `ê â î ô û ë ï ç œ ’ « » …` ne sont pas dans GSM-7 ; un seul de ces caractères fait tomber la limite de 160 à 70 caractères. → normalisation typographique silencieuse (`’`→`'`, `…`→`...`, `«»`→`"`, `œ`→`oe`) et proposition explicite « Simplifier les accents pour tenir en 1 SMS » **[V]**.
6. **Lien de réservation dans un SMS d'un segment** : l'URL `workers.dev` + jeton occupe ~60 caractères. Les modèles « Invitation à réserver » doivent tenir en ≤ 95 caractères de texte.
7. **Expéditeur OVH** : un expéditeur alphanumérique est obligatoire pour envoyer des URL, demande une pièce justificative et ~72 h de validation, et interdit les réponses. → démarche à lancer dès la phase 5, pas en phase 6.
8. **Sous-domaine `workers.dev`** : peu rassurant dans un SMS, parfois filtré par les réseaux académiques, et lie les passkeys et les liens à ce nom. → accepté pour le prototype ; un changement de domaine impose de ré-enrôler les passkeys et de régénérer les liens (procédure prévue).
9. **Crédits lors d'une réservation par un parent** (non authentifié) : la réservation ne doit jamais échouer faute de crédits. → la réservation est validée, les rappels sont créés seulement si les crédits existent, sinon l'enseignant est notifié.
10. **Super administrateur et « erreurs techniques »** : les journaux ne contiennent aucune donnée de famille (identifiants internes uniquement).
11. **Simulation avec de vrais contacts** : importer de vraies coordonnées, même sans envoi, est déjà un traitement de données personnelles → validation DPO requise avant tout import réel.
12. **Tables manquantes dans la liste du §20** : ajout de `passkeys`, `sessions`, `invitations`, `notifications`, `feedback`, `rate_limits`, `sms_whitelist`, `platform_settings`.
13. **« Répartir les crédits »** et **« consommation mutualisée »** : deux modes gérés par le même mécanisme (comptes + transferts), choisi par école.
14. **Accès de la direction aux autres classes** : par défaut la direction voit tous les contacts de son école (paramètre d'école) **[V]**.

## 3. Stack

| Couche | Choix | Remarque |
|---|---|---|
| Front | React 19, TypeScript strict, Vite, React Router, TanStack Query | SPA ; la page parent est une route de la même SPA, en chunk séparé et léger |
| Style | Tailwind CSS v4, tokens via `@theme` | Voir `DESIGN_SYSTEM.md` |
| Icônes / polices | `lucide-react` ; `@fontsource-variable/dm-sans`, `@fontsource/cormorant-garamond` | Auto-hébergées |
| API | Hono + Zod | Schémas Zod partagés front/back dans `src/shared/` |
| Auth | `@simplewebauthn/server` + `@simplewebauthn/browser` | Sessions opaques maison (modèle Lucia/Oslo) |
| Dates | `date-fns` + `@date-fns/tz` | Fuseau `Europe/Paris` |
| Téléphones | `libphonenumber-js/min` | Front et serveur |
| Import | `papaparse` (CSV), `read-excel-file` (XLSX) | **Dans le navigateur**, chargés à la demande ; le serveur ne reçoit que du JSON validé |
| PWA | `vite-plugin-pwa` | Coquille applicative seulement |
| Tests | Vitest, `@cloudflare/vitest-pool-workers` (D1 local), Playwright (fumée) | Tout tourne en local, gratuitement |
| Déploiement | Wrangler + GitHub Actions | `dev` à chaque push, `prod` manuel |

Toute dépendance hors de cette liste doit être justifiée dans le message de commit.

## 4. Arborescence

```
wrangler.jsonc            # env dev / prod, binding D1 "DB", assets, cron
migrations/NNNN_nom.sql   # wrangler d1 migrations
src/shared/               # pur, isomorphe, sans I/O
  schemas/                # Zod : entrées/sorties d'API
  sms/segments.ts  sms/variables.ts  sms/normalize.ts
  booking/slots.ts booking/reminders.ts
  dates.ts phone.ts
src/worker/
  index.ts                # export default { fetch, scheduled }
  app.ts                  # Hono, montage des routes
  middleware/             # session, tenant, csrf, rateLimit, errors, securityHeaders
  routes/                 # auth, admin, school, contacts, groups, messages, bookings, agenda, history, public
  services/               # credits, messaging, smsEngine, booking, reminders, auth, audit
  repos/                  # SEUL endroit contenant du SQL
  providers/sms/          # SmsProvider.ts, MockSmsProvider.ts, OvhSmsProvider.ts
src/web/
  main.tsx  router.tsx
  ui/                     # composants du design system (aucune logique métier)
  features/<domaine>/     # home, contacts, messages, bookings, agenda, history, settings, admin, parent, auth
  lib/                    # api.ts (fetch typé), drafts.ts, format.ts
  styles/tokens.css
tests/unit  tests/integration  tests/e2e
```

Règles de dépendance : `routes → services → repos` ; `shared` n'importe rien ; `web/ui` n'importe pas `features`.

## 5. Multi-tenant et autorisations

- Chaque ligne métier porte `school_id`. **Toute** fonction de repository prend en premier argument `scope: { schoolId, userId, role }` et filtre sur `school_id`.
- `schoolId` vient **uniquement** de la session (école active, validée contre `school_memberships`). Jamais du corps ni de l'URL.
- Rôles : `director`, `teacher` (dans `school_memberships`) ; `users.is_super_admin` à part.
- Enseignant : accès aux élèves des classes de `classroom_memberships` + ses propres groupes, messages, rendez-vous. Direction : toute l'école.
- Super admin : routes `/api/admin/*` uniquement ; aucune route ne lui renvoie contacts, élèves ou contenus de messages (statistiques agrégées seulement).
- Parent : routes `/api/public/*`, portée limitée au jeton présenté.
- Test générique obligatoire : pour chaque route authentifiée, une session d'une autre école et un enseignant d'une autre classe reçoivent 404.

## 6. Authentification

### Problème
Plan gratuit = 10 ms CPU par requête. Argon2/scrypt/bcrypt dépassent ce budget ; PBKDF2 via WebCrypto est plafonné à 100 000 itérations dans Workers (OWASP : 600 000) et dépasse probablement aussi 10 ms. Un mot de passe correctement protégé est donc impossible gratuitement dans le Worker.

### Options étudiées
| Option | Coût | Verdict |
|---|---|---|
| **Passkeys + liens d'invitation** | 0 €, aucun service tiers | **Retenue** |
| Supabase Auth (mot de passe géré) | 0 €, mais 2ᵉ sous-traitant, pause après inactivité, e-mails de réinitialisation limités sans domaine | Repli n° 1 |
| Workers Paid (5 $/mois) + mot de passe local | Payant | Repli n° 2, naturel à la commercialisation |
| Cloudflare Access (OTP e-mail) | 0 € ≤ 50 utilisateurs | Écartée : page de connexion Cloudflare, plafond de sièges, refonte à la commercialisation |
| Lien magique / OTP par e-mail | Exige un domaine pour l'envoi | Écartée tant qu'aucun domaine n'est acheté |

### Conception retenue
- **Invitation** : le super admin (direction) ou la direction (enseignants) génère un lien à usage unique (jeton 256 bits, seul son SHA-256 est stocké, validité 7 jours) et le transmet par le canal de son choix. Aucun e-mail n'est envoyé par CLASSY.
- **Première connexion** : ouverture du lien → « Activer mon accès » → création de la passkey (Face ID, empreinte, code de l'appareil). Un seul écran.
- **Connexions suivantes** : bouton unique « Se connecter », WebAuthn *discoverable credential* (aucun identifiant à saisir).
- **Autre appareil sans passkey synchronisée** : depuis un appareil connecté, « Connecter un autre appareil » affiche un code court à usage unique (10 min) à saisir sur le nouvel appareil, qui y crée ensuite sa propre passkey si possible.
- **Perte d'accès** : nouveau lien (`purpose='recovery'`) émis par la direction ou le super admin ; journalisé.
- **Sessions** : jeton opaque 256 bits, SHA-256 en base, cookie `__Host-classy_session` (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`), 30 jours glissants, révocables. Déconnexion = suppression de la ligne.
- **CSRF** : `SameSite=Lax` + vérification de l'en-tête `Origin` + en-tête `X-Classy: 1` exigé sur toute requête mutante.
- **Amorçage** : le premier super admin est créé par une commande `wrangler d1 execute` insérant une invitation (script `scripts/bootstrap-admin.ts`).
- L'authentification est isolée dans `services/auth` : ajouter plus tard un mot de passe ou un SSO ne touche pas le reste.

À vérifier en phase 1 sur les appareils réels de la directrice (téléphone et poste de l'école). En cas d'échec : repli n° 1.

## 7. Base de données

### Conventions
- `id` : `TEXT` UUID (`crypto.randomUUID()`). Dates : `INTEGER` millisecondes UTC, suffixe `_at`. Booléens : `INTEGER` 0/1. Énumérations : `TEXT` + `CHECK`.
- Colonnes implicites partout : `id`, `created_at`. `school_id TEXT NOT NULL REFERENCES schools(id)` sur toute table marquée ◆.
- `PRAGMA foreign_keys = ON` (défaut D1). Suppressions réelles (RGPD), pas de suppression logique sauf mention.
- Insertion en masse : `INSERT … SELECT … FROM json_each(?1)` (une requête, un paramètre). Limite D1 : 100 paramètres liés par requête.
- Jetons : jamais stockés en clair, colonne `token_hash` (SHA-256 hex).

### Plateforme et comptes
| Table | Colonnes | Contraintes / index |
|---|---|---|
| `platform_settings` | `key` PK, `value`, `updated_at` | Clés : `real_sending_enabled`, `real_credits_cap`, `default_max_recipients` |
| `schools` | `name`, `kind` (`standard`/`demo`), `parent_school_id`, `status` (`active`/`disabled`), `sms_mode` (`simulation`/`real`), `timezone` | L'école démo est toujours en `simulation` (`CHECK`) |
| `school_settings` ◆ | `school_id` PK, `sender_name`, `max_segments` (1), `max_recipients`, `quiet_start` (`20:00`), `quiet_end` (`08:00`), `reminder_time` (`18:00`), `credit_mode` (`shared`/`allocated`), `director_sees_all` (1), `retention_days` | |
| `school_subscriptions` ◆ | `plan_code`, `status`, `starts_at`, `ends_at`, `max_users`, `note` | Activation manuelle |
| `users` | `email` UNIQUE, `display_name`, `is_super_admin`, `status`, `last_login_at` | |
| `passkeys` | `user_id`, `credential_id` UNIQUE, `public_key` BLOB, `counter`, `transports`, `label`, `last_used_at` | |
| `sessions` | `token_hash` PK, `user_id`, `active_school_id`, `expires_at`, `last_seen_at`, `device_label` | idx `user_id` |
| `invitations` | `token_hash` UNIQUE, `purpose` (`invite`/`recovery`/`device_link`), `email`, `user_id`, `school_id`, `role`, `created_by`, `expires_at`, `used_at` | |
| `school_memberships` ◆ | `user_id`, `role` (`director`/`teacher`), `status`, `credit_cap` | UNIQUE(`school_id`,`user_id`) |
| `audit_logs` | `school_id` NULL, `actor_user_id`, `action`, `target_type`, `target_id`, `meta` (JSON sans donnée personnelle) | idx (`school_id`,`created_at`) |
| `rate_limits` | `key` PK, `window_start`, `count` | Purge par le cron |
| `feedback` ◆ | `user_id`, `message`, `context` | |
| `notifications` ◆ | `user_id`, `type`, `ref_type`, `ref_id`, `read_at` | idx (`user_id`,`read_at`) |

### Contacts
| Table | Colonnes | Contraintes / index |
|---|---|---|
| `classrooms` ◆ | `name`, `level`, `school_year`, `archived_at` | |
| `classroom_memberships` ◆ | `classroom_id`, `user_id` | PK(`classroom_id`,`user_id`) |
| `students` ◆ | `classroom_id`, `first_name`, `last_name`, `search` (minuscules sans accents) | idx (`school_id`,`search`), (`classroom_id`) |
| `contacts` ◆ | `display_name`, `phone`, `phone2`, `email` | UNIQUE(`school_id`,`phone`) ; E.164 |
| `student_contacts` ◆ | `student_id`, `contact_id`, `position` | PK(`student_id`,`contact_id`) ; `ON DELETE CASCADE` |
| `groups` ◆ | `owner_user_id`, `name`, `scope` (`personal`/`school`) | |
| `group_members` ◆ | `group_id`, `student_id` | PK ; `ON DELETE CASCADE` |

L'unité de sélection est **l'élève** ; les destinataires sont ses contacts ; le dédoublonnage se fait sur le **numéro**.

### Messages
| Table | Colonnes | Contraintes / index |
|---|---|---|
| `message_templates` | `school_id` NULL (modèle système), `owner_user_id`, `name`, `body` | |
| `message_campaigns` ◆ | `author_user_id`, `series_id`, `body_template`, `audience` (JSON : ids de classes, groupes, élèves), `mode`, `run_at`, `event_date`, `offset_label`, `status` (`scheduled`/`processing`/`done`/`canceled`), `recipients_count`, `credits_reserved`, `idempotency_key` | UNIQUE(`school_id`,`idempotency_key`) |
| `sms_jobs` ◆ | `campaign_id`, `appointment_id`, `reminder_kind`, `author_user_id`, `account_id`, `contact_id`, `to_phone`, `body`, `encoding`, `segments`, `credits`, `mode`, `run_at`, `status`, `attempts`, `lock_id`, `locked_at`, `provider`, `provider_ref`, `error_code`, `sent_at`, `delivered_at`, `dedupe_key` | UNIQUE(`dedupe_key`) ; idx (`status`,`run_at`), (`campaign_id`), (`appointment_id`) |
| `sms_delivery_events` ◆ | `job_id`, `type`, `provider_status`, `detail` | Aucun numéro |
| `sms_whitelist` | `phone` PK, `label` | Mode réel restreint |

`series_id` regroupe les rappels d'un même événement (une campagne par date d'envoi).
`dedupe_key` = `c:<campaign_id>:<to_phone>` ou `a:<appointment_id>:<version>:<reminder_kind>`.
Statuts de `sms_jobs` : `scheduled` → `processing` → `accepted` → `delivered` | `failed` ; `simulated` ; `canceled` ; `needs_review` ; `skipped`.

### Rendez-vous
| Table | Colonnes | Contraintes / index |
|---|---|---|
| `booking_campaigns` ◆ | `owner_user_id`, `title`, `location`, `instructions`, `slot_minutes`, `gap_minutes`, `deadline_at`, `max_per_family` (1), `status` (`draft`/`open`/`closed`), `idempotency_key` | UNIQUE(`school_id`,`idempotency_key`) |
| `booking_slots` ◆ | `campaign_id`, `starts_at`, `ends_at`, `status` (`open`/`removed`) | UNIQUE(`campaign_id`,`starts_at`) |
| `appointments` ◆ | `owner_user_id`, `campaign_id`, `slot_id`, `student_id`, `contact_id`, `starts_at`, `ends_at`, `location`, `origin` (`teacher`/`parent`), `status` (`confirmed`/`canceled`), `version`, `reminders_state` (`pending`/`ok`/`no_credit`/`none`), `canceled_at`, `idempotency_key` | **UNIQUE(`slot_id`) WHERE `status='confirmed'`** ; idx (`owner_user_id`,`starts_at`) |
| `reminder_rules` ◆ | `owner_type` (`user`/`booking_campaign`/`appointment`), `owner_id`, `kind` (`confirmation`/`before`), `offset_days`, `send_time`, `enabled`, `body` | Résolution : rendez-vous > campagne > utilisateur > défaut |
| `booking_tokens` ◆ | `token_hash` UNIQUE, `kind` (`individual`/`generic`), `campaign_id`, `student_id`, `expires_at`, `revoked_at`, `last_used_at` | |

### Crédits
| Table | Colonnes | Contraintes |
|---|---|---|
| `credit_accounts` ◆ | `kind` (`real`/`simulation`), `owner_type` (`school`/`user`), `user_id`, `available`, `reserved`, `consumed` | **`CHECK(available >= 0 AND reserved >= 0)`** ; UNIQUE(`school_id`,`kind`,`owner_type`,`user_id`) |
| `credit_ledger` ◆ | `account_id`, `type` (`grant`/`transfer_in`/`transfer_out`/`reserve`/`release`/`consume`/`adjust`), `amount`, `job_id`, `campaign_id`, `actor_user_id`, `note`, `idempotency_key` UNIQUE | Ajout seul, jamais d'UPDATE ni de DELETE |

## 8. Crédits

- 1 crédit = 1 segment vers un mobile de France métropolitaine (prototype : numéros `+336` / `+337` uniquement).
- Les soldes de `credit_accounts` sont une projection ; le registre fait foi. Invariant vérifié une fois par jour par le cron : `available + reserved + consumed = Σ(grant + transfer_in − transfer_out + adjust)`.
- **Réserver** (programmation) — un seul `db.batch` :
  1. `UPDATE credit_accounts SET available = available - ?, reserved = reserved + ? WHERE id = ?` → échec du `CHECK` si solde insuffisant, tout le lot est annulé ;
  2. `INSERT credit_ledger` (`reserve`) ;
  3. `INSERT message_campaigns` (échec sur `idempotency_key` en cas de double validation) ;
  4. `INSERT sms_jobs … FROM json_each(?)`.
- **Consommer** (envoi accepté) : `reserved -= n`, `consumed += n`, ligne `consume`. Si le prestataire facture un nombre différent, ligne `adjust`.
- **Libérer** (annulation, échec certain) : `reserved -= n`, `available += n`, ligne `release`.
- Compte débité : compte de l'utilisateur si `credit_mode='allocated'`, sinon compte de l'école avec contrôle de `school_memberships.credit_cap`.
- Garde-fous, dans l'ordre : interrupteur global → licence active → mode de l'école → liste blanche → `max_recipients` → `max_segments` → plafond individuel → solde.
- Plafond du prototype : la somme des `grant` réels ne peut pas dépasser `real_credits_cap`. Le compte OVH ne contient physiquement que le pack acheté, recharge automatique désactivée : le dépassement est impossible même en cas de bug.
- École démo : compte `simulation` réalimenté automatiquement.

## 9. Moteur SMS

### Interface fournisseur
```ts
interface SmsProvider {
  readonly name: 'mock' | 'ovh';
  send(msg: { ref: string; to: string; body: string; sender: string }): Promise<SendResult>;
  getStatus(providerRef: string): Promise<'pending' | 'delivered' | 'failed' | 'unknown'>;
  findByRef?(ref: string): Promise<string | null>; // rapprochement d'un envoi incertain
}
type SendResult =
  | { kind: 'accepted'; providerRef: string; creditsCharged: number }
  | { kind: 'rejected'; code: string }            // certain : rien n'est parti
  | { kind: 'uncertain'; code: string };          // délai dépassé, 5xx, coupure réseau
```
`MockSmsProvider` : aucun appel réseau, résultat `accepted` immédiat, scénarios d'erreur injectables pour les tests.
Le choix du fournisseur dépend de `sms_jobs.mode` ; `OvhSmsProvider` n'est instanciable que si les secrets existent.

### Création des jobs (`services/messaging`)
1. Résoudre l'audience → élèves → contacts → **numéros uniques**.
2. Pour chaque numéro : rendre les variables, normaliser, calculer encodage / segments / crédits (`shared/sms`).
3. Appliquer les garde-fous (§8), puis le lot de réservation.
4. Envoi « Maintenant » : `run_at = now`, puis `ctx.waitUntil(processDueJobs())` pour un départ immédiat ; le cron prend le relais pour le reste.

### Boucle `processDueJobs` (cron `* * * * *` et envoi immédiat)
1. Lire `real_sending_enabled`. S'il est coupé, les jobs réels restent `scheduled` (affichés « En pause »).
2. **Réclamer** en une requête atomique :
   `UPDATE sms_jobs SET status='processing', lock_id=?, locked_at=?, attempts=attempts+1 WHERE id IN (SELECT id FROM sms_jobs WHERE status='scheduled' AND run_at<=? ORDER BY run_at LIMIT 10) RETURNING …`
3. Pour chaque job, puis un `db.batch` par job :
   - `accepted` → `accepted` (ou `simulated` en simulation), `provider_ref`, consommation, événement ;
   - `rejected` → `failed`, libération, événement ; si l'erreur est transitoire et certaine (429) et `attempts < 3` → retour à `scheduled` avec délai croissant ;
   - `uncertain` → **`needs_review`**, crédits laissés réservés, notification à l'auteur. Jamais de renvoi.
4. **Verrous périmés** : `processing` depuis plus de 10 min → `needs_review`.
5. **Rapprochement** : au plus 10 jobs `accepted` de moins de 48 h par passage → `getStatus` → `delivered` / `failed`. Pour un `needs_review`, `findByRef` permet de trancher sans renvoyer.
6. **Retards** : job `scheduled` en retard de plus de 15 min alors que l'interrupteur est actif → entrée d'audit.
7. Une fois par jour : invariant des crédits, purge de `rate_limits`, sessions et jetons expirés, application de `retention_days`.

Résolution manuelle d'un `needs_review` (écran Historique) : « Il a bien été reçu » (consommer) ou « Il n'est pas parti » (libérer, renvoi possible).

### Segments (`shared/sms/segments.ts`)
- GSM-7 : 160 caractères en 1 segment, 153 par segment au-delà ; les caractères d'extension `^ { } \ [ ] ~ | €` comptent double.
- UCS-2 dès qu'un caractère sort de GSM-7 : 70 en 1 segment, 67 au-delà, comptés en unités UTF-16 (un emoji = 2).
- Plafond applicatif : `school_settings.max_segments` (1 par défaut), jamais plus de 3.

### OVH (`OvhSmsProvider`)
- `POST https://eu.api.ovh.com/1.0/sms/{service}/jobs` avec `message`, `receivers:[to]`, `sender`, `noStopClause:true`, `tag:<ref court>`, `coding` ; statut : `GET /sms/{service}/outgoing/{id}`.
- Signature OVH : `"$1$" + SHA1(secret+consumerKey+méthode+URL+corps+horodatage)`, via WebCrypto.
- Un appel par job (traçabilité un pour un). 10 envois + 10 rapprochements par passage, sous la limite de 50 sous-requêtes.
- À confirmer en phase 6 sur la documentation et la console OVH : filtre par `tag`, comportement de `coding`, restrictions horaires, champ de facturation renvoyé.

## 10. Moteur de réservation

### Créneaux (`shared/booking/slots.ts`)
Fonction pure `(dates[], début, fin, durée, pause) → créneaux[]`, calculée en heure de Paris puis convertie en UTC. Exemple de référence : 16:30–18:30, 15 min, sans pause → 8 créneaux. L'aperçu côté navigateur utilise la même fonction ; le serveur recalcule.

### Liens
- **Individuel** : `/r/<jeton>` (128 bits, base64url) lié à un élève et une campagne. Identifie la famille sans compte.
- **Générique** (affichage, ENT) : `/r/<jeton>` de type `generic` → vérification « prénom de l'enfant + 4 derniers chiffres du téléphone connu de l'école », limitée à 5 essais par quart d'heure, puis échange contre un jeton individuel.
- Expiration : date limite de la campagne + 30 jours. Révocable. `Referrer-Policy: no-referrer`.
- L'API publique ne renvoie que : école, enseignant, intitulé, lieu, consignes, créneaux libres (heures seules), rendez-vous de la famille.

### Réserver (parent)
Lot 1 : `INSERT INTO appointments … SELECT … WHERE` créneau `open`, campagne `open`, date limite non dépassée, quota famille non atteint. L'index unique partiel sur `slot_id` garantit qu'un seul des deux parents simultanés réussit ; l'autre reçoit « Ce créneau vient d'être pris » avec la liste rafraîchie.
Lot 2 : rappels (calcul §11) → réservation de crédits + jobs. En cas d'échec du `CHECK` : `reminders_state='no_credit'` et notification à l'enseignant. Le cron rattrape les rendez-vous restés `pending`.

### Modifier
Un seul lot : annuler l'ancien rendez-vous, insérer le nouveau (`version + 1`). Si le nouveau créneau est pris, la violation d'unicité annule tout et l'ancien rendez-vous est conservé. Puis : annulation des jobs `scheduled` de l'ancien, libération, création des nouveaux (la `dedupe_key` versionnée empêche tout doublon).

### Annuler
Un seul lot, dans cet ordre : libération des crédits des jobs encore `scheduled` (montant calculé par sous-requête), ligne de registre, jobs → `canceled`, rendez-vous → `canceled`, notification à l'enseignant. Le créneau redevient libre par le simple effet de l'index partiel.

### Mode A (l'enseignant fixe le rendez-vous)
Même table `appointments`, `slot_id` nul, `origin='teacher'`. Chevauchement avec un autre rendez-vous du même enseignant : avertissement, non bloquant.

### Rappels (`shared/booking/reminders.ts`)
Entrées : date du rendez-vous, instant présent, règles. Sortie : liste d'envois.
- Défauts : confirmation immédiate, J-7 et J-1 à `reminder_time`.
- Un rappel dont l'heure est passée est ignoré.
- Un rappel situé à moins de 12 h du message précédent pour le même rendez-vous est ignoré.
- Une confirmation tombant pendant les heures calmes est reportée à `quiet_end`.

## 11. Dates

- Stockage en millisecondes UTC ; affichage et saisie en `Europe/Paris`.
- Les calculs « N jours avant à HH:mm » se font en **date locale** puis sont convertis en UTC (jamais `− N × 24 h`).
- Tests obligatoires autour du 28 mars 2027 et du 31 octobre 2027 (heure inexistante, heure dupliquée).

## 12. Simulation et réel

| | Simulation | Réel |
|---|---|---|
| Fournisseur | `MockSmsProvider` | `OvhSmsProvider` |
| Compte de crédits | `kind='simulation'` | `kind='real'` |
| Statut final | `simulated` | `accepted` / `delivered` |
| Interface | Bandeau « Simulation » permanent | Aucun bandeau |

Le mode est figé sur chaque campagne et chaque job à leur création. Passer une école en réel exige : super admin, `real_sending_enabled`, licence active, expéditeur validé ; tant que la liste blanche n'est pas levée, seuls ses numéros sont joignables.

## 13. PWA

Manifeste, icônes, `display: standalone`, couleur de thème ivoire. Le service worker ne met en cache que la coquille (JS, CSS, polices, icônes). Aucune réponse d'API n'est mise en cache (`Cache-Control: no-store`). Hors connexion : écran sobre « Connexion nécessaire ». Mise à jour automatique au prochain lancement. Les brouillons locaux ne contiennent que du texte de message et des identifiants internes, jamais de coordonnées.

## 14. Limites gratuites à respecter dans le code

| Limite | Conséquence |
|---|---|
| 10 ms CPU par requête et par cron | Pas de hachage lent, pas d'analyse de fichier côté serveur, pas de boucle lourde |
| 50 sous-requêtes externes par invocation | Lots de 10 envois + 10 rapprochements |
| Nombre de requêtes D1 par invocation limité (50 à confirmer) | Insertion en masse par `json_each`, pas de requête dans une boucle, un `batch` par job dans le moteur |
| 100 paramètres liés par requête | `json_each` pour les listes |
| 5 M lignes lues, 100 k écrites par jour ; blocage dur depuis le 01/09/2026 | Index sur tout filtre, pagination, pas de `SELECT *` sans `LIMIT` |
| 100 k requêtes par jour | Les assets statiques ne comptent pas ; pas d'interrogation périodique côté navigateur plus fréquente qu'une fois par minute |

## 15. Évolution commerciale sans refonte

Déjà en place : multi-école, licences, quotas, registre des crédits, fournisseur SMS abstrait, repositories, paramètres en base.
Passages prévus : Workers Paid (lève les limites CPU, permet le mot de passe) · domaine propre (ré-enrôlement des passkeys, e-mails transactionnels) · PostgreSQL (réécriture des repositories seulement) · achat de packs et paiement (alimente `credit_ledger` par des `grant`) · second fournisseur SMS (nouvelle classe `SmsProvider`).
