# COÛTS ET QUOTAS — CLASSY

> À relire avant d'ajouter un service, une dépendance hébergée, un cron ou une requête lourde.
> Règle : **aucun service payant, aucun moyen de paiement enregistré chez Cloudflare, aucun achat sans autorisation écrite du porteur du projet.**

## 1. Budget du prototype

| Poste | Coût | État |
|---|---|---|
| Cloudflare Workers, assets statiques, cron, D1 | 0 € | Plan gratuit |
| Sous-domaine `workers.dev` | 0 € | |
| GitHub privé + Actions | 0 € | |
| Authentification (passkeys, dans le Worker) | 0 € | Aucun service tiers |
| Polices, icônes, bibliothèques | 0 € | Licences libres (OFL, ISC, MIT) |
| Pack de 100 SMS OVHcloud | 6 € HT, soit 7,20 € TTC | **À acheter en phase 6, après autorisation** |
| **Total** | **7,20 € TTC** | |

## 2. Quotas gratuits et usage attendu

Hypothèse du pilote : 1 école, 10 professionnels, 300 familles.

| Ressource | Quota gratuit | Usage estimé | Marge |
|---|---|---|---|
| Requêtes Workers | 100 000 par jour | < 3 000 (API) + 1 440 (cron) | Large |
| Temps CPU | 10 ms par requête et par cron | 1 à 5 ms | À surveiller sur l'import et la création de campagne |
| Sous-requêtes externes | 50 par invocation | 20 au plus (moteur SMS) | Correcte |
| Cron Triggers | 5 par compte | 1 | |
| D1 lignes lues | 5 millions par jour | < 100 000 | Large si chaque filtre est indexé |
| D1 lignes écrites | 100 000 par jour | < 5 000 | Large |
| D1 stockage | 500 Mo par base, 5 Go au total | < 20 Mo | |
| D1 bases | 10 par compte | 2 (`dev`, `prod`) | |
| D1 restauration à un instant donné | 7 jours | | Complétée par un export hebdomadaire |
| Taille du Worker | 3 Mo compressés | < 500 ko | |
| GitHub Actions (dépôt privé) | 2 000 minutes par mois | < 200 | |

Points d'attention :
- Depuis le 1ᵉʳ septembre 2026, les requêtes D1 **échouent** dès que le quota quotidien de lectures ou d'écritures est dépassé sur le plan gratuit (remise à zéro à minuit UTC). Sans moyen de paiement, un dépassement provoque une panne, pas une facture.
- Les assets statiques ne sont pas comptés dans les requêtes Workers.
- Les chiffres de ce tableau ont été relevés en décembre 2026 ; les revérifier sur les pages officielles en phase 7.

## 3. Crédits SMS

- 1 crédit = 1 SMS de 160 caractères GSM-7 vers la France métropolitaine. Un caractère hors GSM-7 (`ê`, `ç`, `’`, emoji) ramène la limite à 70 caractères.
- L'expéditeur alphanumérique (nécessaire pour envoyer un lien) est gratuit mais demande une pièce justificative et environ 72 h.
- La recharge automatique OVH doit rester **désactivée**.

Répartition conseillée des 100 crédits :

| Usage | Crédits |
|---|---|
| Tests techniques (phase 6) | 10 |
| Réserve de sécurité | 10 |
| École pilote | 80 |

Ordres de grandeur : un message à une classe de 25 familles = 25 crédits ; une campagne de rendez-vous avec deux rappels = 50 crédits. L'enveloppe couvre environ trois envois à une classe : pendant le pilote, les invitations passent par le lien (ENT, partage) et le SMS est réservé aux rappels utiles. Toute recharge est une nouvelle décision du porteur du projet.

## 4. Ce qui déclencherait une dépense

| Déclencheur | Coût indicatif | Statut |
|---|---|---|
| Workers Paid (plus de CPU, mots de passe, quotas D1 étendus) | 5 $ par mois | Interdit sans autorisation ; première étape de la commercialisation |
| Nom de domaine | ~10 € par an | Interdit pendant le prototype |
| Recharge de SMS | 7,20 € TTC les 100 | Sur autorisation |
| Supabase Pro, service d'e-mail, Turnstile payant, toute API d'IA | Variable | Interdits |

## 5. Suivi

- Hebdomadaire pendant le pilote : console Cloudflare (requêtes, erreurs CPU, lignes D1), solde OVH comparé au registre CLASSY.
- L'espace `/admin` affiche : crédits accordés, réservés, consommés, par école ; nombre de jobs par statut.
- Tout écart entre le solde OVH et le registre est traité comme un incident.
- Consigner chaque dépense réelle ci-dessous.

## 6. Journal des dépenses

| Date | Objet | Montant | Autorisé par |
|---|---|---|---|
| — | Aucune dépense à ce jour | 0 € | — |

## 7. Sources

- [Limites de Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits)
- [Tarifs de Cloudflare D1](https://developers.cloudflare.com/d1/platform/pricing/)
- [Limites de Cloudflare D1](https://developers.cloudflare.com/d1/platform/limits)
- [Application des limites gratuites de D1 au 1ᵉʳ septembre 2026](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/)
- [Tarifs SMS OVHcloud](https://www.ovhcloud.com/fr/sms/prices/)
- [Expéditeurs SMS OVHcloud](https://docs.ovhcloud.com/fr/guides/web-cloud/messaging/sms/sms-senders)
