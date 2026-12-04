# SÉCURITÉ ET RGPD — CLASSY

> À lire avant de toucher à l'authentification, aux routes, aux journaux, aux liens publics ou aux secrets.

## 1. Données traitées

| Donnée | Personnes | Sensibilité | Emplacement |
|---|---|---|---|
| Prénom, nom, classe | Élèves (mineurs) | Élevée | D1 (UE) |
| Nom, téléphone, e-mail facultatif | Responsables | Élevée | D1 ; téléphone et texte transmis à OVH lors d'un envoi réel |
| Contenu des messages, rendez-vous | Familles | Moyenne | D1 |
| E-mail, nom, passkey (clé publique) | Professionnels | Faible | D1 |

Jamais collecté : santé, évaluations, situation familiale, adresse postale, photo. Aucun champ de texte libre attaché à un élève.

## 2. Menaces principales et parades

| Menace | Parade |
|---|---|
| Fuite entre écoles ou entre classes | `school_id` issu de la session, filtré dans chaque repository ; test générique d'isolation |
| Vol de session | Cookie `__Host-`, `HttpOnly`, `Secure`, `SameSite=Lax` ; jeton haché en base ; révocation |
| Hameçonnage des identifiants | Passkeys liées au domaine ; aucun mot de passe à voler |
| Lien d'invitation intercepté | Usage unique, 7 jours, haché, journalisé ; la passkey créée est visible dans Réglages |
| Énumération des liens de réservation | Jetons de 128 bits, hachés, expirants, révocables ; limitation de débit |
| Double réservation, solde négatif | Contraintes SQL dans un lot transactionnel |
| Double envoi | `dedupe_key` unique, verrou atomique, statut `needs_review` sans renvoi automatique |
| Dérive budgétaire | Interrupteur global, plafonds, liste blanche, compte OVH sans recharge automatique |
| Fuite de secrets | Secrets Cloudflare, absents de `dev`, du dépôt, du bundle et des journaux |
| XSS | React (échappement par défaut), aucun `dangerouslySetInnerHTML`, CSP stricte |
| CSRF | `SameSite=Lax`, contrôle de `Origin`, en-tête `X-Classy` sur les requêtes mutantes |
| Abus des pages publiques | Limitation par adresse IP et par jeton ; Turnstile (gratuit) activable si nécessaire |
| Import malveillant | Analyse dans le navigateur, validation Zod côté serveur, plafond de 500 lignes par import |

## 3. Authentification et sessions

Voir `ARCHITECTURE.md` §6. Points de contrôle :
- Bibliothèque `@simplewebauthn` uniquement ; aucune primitive cryptographique écrite à la main. Les seuls usages directs de WebCrypto sont `getRandomValues`, SHA-256 pour hacher les jetons, et la signature exigée par l'API OVH.
- `userVerification: 'required'`, `residentKey: 'required'`, vérification de l'origine et du `rpId` issus de la configuration de l'environnement.
- Comparaison des jetons par recherche du hachage en base (jamais de comparaison de chaînes en clair).
- Session : 30 jours glissants ; liste des appareils et révocation dans Réglages ; désactiver un compte supprime ses sessions.
- Toute émission de lien d'invitation ou de récupération est inscrite dans `audit_logs`.

## 4. Autorisations

- Vérifiées côté serveur à chaque requête, dans le middleware `tenant` puis dans le service.
- Un identifiant d'objet venu du navigateur est toujours relu en base avec `school_id` (et la classe pour un enseignant). Objet hors portée → 404.
- Super admin : aucune route ne renvoie coordonnées, élèves ou contenus de messages.
- Parents : portée strictement limitée au jeton ; réponses minimales.

## 5. Limitation de débit (table `rate_limits`)

| Cible | Seuil |
|---|---|
| Utilisation d'un lien d'invitation ou d'un code d'appareil | 5 par 15 min par IP |
| Tentatives WebAuthn | 10 par 15 min par IP |
| Vérification d'un lien générique | 5 par 15 min par IP et par jeton |
| Réservation, modification, annulation publiques | 10 par heure par jeton |
| Création de campagne de messages | 20 par heure par utilisateur |
| Import | 10 par heure par utilisateur |

Réponse 429 avec un message clair et le délai d'attente.

## 6. En-têtes

`Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`
`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` vide, `Cache-Control: no-store` sur `/api/*`. Aucun script, police ou traceur tiers.

## 7. Journaux

- Autorisé : identifiants internes, codes d'erreur, durées, compteurs.
- Interdit : numéros, noms, e-mails, contenu des messages, jetons, cookies, corps de requête, réponses brutes d'OVH.
- Un utilitaire unique `log()` n'accepte qu'une liste fermée de champs. `console.log` direct est interdit par une règle de lint.
- `audit_logs` : création, modification, désactivation d'école ; invitations ; changement de rôle ; attribution et transfert de crédits ; changement de mode ; interrupteur ; export ; suppression ; résolution d'un `needs_review`.

## 8. Secrets

| Nom | Environnement | Usage |
|---|---|---|
| `OVH_APP_KEY`, `OVH_APP_SECRET`, `OVH_CONSUMER_KEY`, `OVH_SMS_SERVICE` | `prod` seulement | Envoi réel |
| `CLOUDFLARE_API_TOKEN` | Secrets GitHub Actions | Déploiement |

Variables non secrètes dans `wrangler.jsonc` : `APP_ENV`, `APP_ORIGIN`, `RP_ID`.
Droits du jeton OVH limités à : `POST /sms/*/jobs`, `GET /sms/*/outgoing*`, `GET /sms/*/jobs*`, `GET /sms/*`.
`.dev.vars` est ignoré par git. Un test de phase 6 vérifie qu'aucun nom de secret n'apparaît dans le bundle.

**Renouvellement** (tous les 6 mois, à chaque départ d'un intervenant, à chaque soupçon) : créer le nouveau jeton → `wrangler secret put` → déployer → vérifier un envoi → révoquer l'ancien → inscrire la date dans `PROJECT_STATUS.md`.

## 9. RGPD

- **Rôles** : l'école (ou son autorité de tutelle) est responsable de traitement ; l'exploitant de CLASSY est sous-traitant. Un accord de sous-traitance est nécessaire avant tout usage réel.
- **Sous-traitants ultérieurs** : Cloudflare (hébergement, exécution ; base en juridiction UE, mais société américaine et exécution du code sur le réseau mondial → examiner l'accord de traitement et les clauses de transfert) ; OVHcloud (France ; téléphone et texte des SMS). GitHub n'héberge que le code, jamais de données.
- **Minimisation** : champs du §1 seulement.
- **Conservation** (paramètre `retention_days`, 400 jours par défaut) : le corps et le numéro des SMS envoyés sont effacés après 90 jours, les statistiques sont conservées ; les jetons expirés sont purgés ; les contacts sont supprimés à la clôture de l'expérimentation sauf décision contraire.
- **Droits** : export des contacts d'une école (CSV), suppression d'un contact, d'une classe ou d'une école en cascade, rectification directe.
- **Information des familles** : mention sur la page parent (qui traite quoi, pour quoi, combien de temps, à qui s'adresser). Texte à valider par le DPO.
- **Interdits** : traceurs, statistiques comportementales, usage des données pour entraîner une IA, données réelles dans `dev` ou dans les tests.
- **Sauvegardes** : restauration à un instant donné de D1 (7 jours sur le plan gratuit) + export hebdomadaire `wrangler d1 export` conservé chiffré hors du dépôt, supprimé après 30 jours. Restauration testée en phase 7.

## 10. Incident

1. **Contenir** : couper `real_sending_enabled`, révoquer les sessions, renouveler les secrets, désactiver l'école touchée.
2. **Qualifier** : quelles données, combien de personnes, depuis quand (`audit_logs`, journaux Workers).
3. **Notifier** : l'école et son DPO sous 24 h ; l'école décide de la notification à la CNIL (72 h) et aux familles.
4. **Corriger**, puis consigner l'incident et la correction dans `PROJECT_STATUS.md`.

## 11. Contrôles avant le passage en réel

- [ ] Test d'isolation vert sur toutes les routes
- [ ] Aucune donnée personnelle dans les journaux (relecture d'un échantillon)
- [ ] Aucun secret dans le bundle ni dans l'historique git
- [ ] En-têtes de sécurité présents sur toutes les réponses
- [ ] Limitation de débit vérifiée sur les routes publiques
- [ ] Jeton expiré, révoqué ou inconnu : même réponse neutre
- [ ] Interrupteur global testé
- [ ] Recharge automatique OVH désactivée, droits du jeton OVH minimaux
- [ ] Sauvegarde et restauration testées
- [ ] Accord de sous-traitance, validation de l'institution et du DPO obtenus
- [ ] Liste blanche active jusqu'à cette validation

## 12. Transfert de propriété

Transférer le dépôt GitHub → ajouter le repreneur au compte Cloudflare ou déplacer le Worker et réimporter la base (`d1 export` puis `d1 execute`) → renouveler tous les secrets → transférer ou recréer le compte SMS OVH (les crédits ne se transfèrent qu'au sein d'un même compte client) → mettre à jour l'accord de sous-traitance → supprimer les accès de l'ancien exploitant. Un changement de domaine impose de ré-enrôler les passkeys et de régénérer les liens de réservation.
