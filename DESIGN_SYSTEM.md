# DESIGN SYSTEM — CLASSY

> À lire avant de créer ou modifier un écran ou un composant.
> Sommaire : 1 Intention · 2 Couleurs · 3 Typographie · 4 Espacement et formes · 5 Mouvement · 6 Composants · 7 Mise en page · 8 Règles zéro friction · 9 Voix · 10 Plans d'écran · 11 Accessibilité

## 1. Intention

Une maison française élégante : calme, délicate, sûre d'elle. Beaucoup d'air, peu d'éléments, une typographie à empattements pour les titres, des couleurs naturelles désaturées. Jamais l'allure d'un logiciel administratif, d'un ENT ou d'un tableau de bord.

Trois tests avant de valider un écran :
1. L'action principale se repère en une seconde.
2. Rien ne peut être retiré sans perdre une fonction.
3. L'écran reste beau avec des données vides, une seule ligne, et cinquante lignes.

Interdits : dégradés, ombres marquées, emojis dans l'interface, illustrations génériques, pictogrammes multicolores, cartes imbriquées, tableaux denses sur mobile, mentions en majuscules espacées au-dessus des titres.

## 2. Couleurs

Tokens déclarés une seule fois dans `src/web/styles/tokens.css` (`@theme` Tailwind v4). Aucune couleur en dur dans les composants.

| Token | Valeur | Usage |
|---|---|---|
| `--color-bg` | `#F8F5F0` | Fond de page |
| `--color-surface` | `#FFFDFC` | Cartes, feuilles, champs |
| `--color-sage` | `#DCE6DE` | Fond d'accent, sélection, carte « message » |
| `--color-blush` | `#EADFD8` | Fond d'accent, carte « rendez-vous », pastille Simulé |
| `--color-sand` | `#E8E0D2` | Fond neutre, bandeau Simulation, pastille Programmé |
| `--color-primary` | `#526B59` | Bouton principal, liens, icône active |
| `--color-primary-hover` | `#465C4C` | Survol |
| `--color-primary-press` | `#3B4E40` | Appui |
| `--color-text` | `#3E3A36` | Texte principal |
| `--color-text-soft` | `#736B64` | Texte secondaire, **uniquement sur `bg` et `surface`** |
| `--color-border` | `#E5DED5` | Séparateurs, contour de carte (décoratif) |
| `--color-border-strong` | `#8F857C` | Contour des champs et cases (contraste 3:1 requis) |
| `--color-danger` | `#A34740` | Erreur, action destructive |
| `--color-danger-bg` | `#F6E7E4` | Fond de message d'erreur |
| `--color-warning` | `#8A6A2F` | Avertissement (texte) |
| `--color-warning-bg` | `#F3EAD6` | Fond d'avertissement |

Contrastes calculés (à revérifier automatiquement en phase 2) :

| Paire | Rapport | Verdict |
|---|---|---|
| Blanc sur `primary` | 5,8 | AA |
| `text` sur `bg` | > 10 | AAA |
| `text-soft` sur `bg` | 4,8 | AA |
| `text-soft` sur `sage` | 4,1 | **Insuffisant** → utiliser `text` sur les fonds pastel |
| `danger` sur `bg` | 5,5 | AA |
| `border` sur `bg` | 1,2 | Décoratif seulement |
| `border-strong` sur `bg` | 3,3 | Conforme pour les contours de champ |

Règles : les pastels ne portent jamais de texte secondaire ni d'action. Une information n'est jamais transmise par la couleur seule (toujours un libellé ou une icône).

## 3. Typographie

| Rôle | Police | Graisse | Taille / interligne (mobile → ≥ 768 px) |
|---|---|---|---|
| Logo | Cormorant Garamond, capitales, interlettrage 0,18 em | 500 | 22 → 26 |
| Titre d'écran | Cormorant Garamond | 500 | 30/36 → 38/44 |
| Titre de section | Cormorant Garamond | 600 | 24/30 |
| Titre de carte | DM Sans | 600 | 18/26 |
| Corps | DM Sans | 400 | 16/24 |
| Libellé, bouton | DM Sans | 500 | 16/24 |
| Secondaire | DM Sans | 400 | 14/20 |
| Mention | DM Sans | 400 | 13/18 (minimum absolu) |

- Cormorant Garamond uniquement à 24 px et plus (trop fine en dessous).
- Chiffres en `tabular-nums` pour heures, compteurs, crédits.
- Champs de saisie à 16 px minimum (pas de zoom automatique sur iPhone).
- Polices auto-hébergées, `font-display: swap`, sous-ensemble latin, préchargement des deux fichiers principaux.

## 4. Espacement et formes

- Échelle (px) : 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64. Marge de page : 20 (mobile), 32 (tablette), 48 (ordinateur). Espace entre cartes : 16. Intérieur de carte : 20 → 24.
- Largeur de lecture : 560 px pour les parcours, 960 px pour les listes sur ordinateur.
- Rayons : 10 (champs, boutons), 16 (cartes), 24 (feuilles basses), 999 (pastilles).
- Bordure : 1 px `border`. Ombre : aucune sur les cartes ; `0 8px 24px rgb(62 58 54 / 0.08)` réservée aux éléments flottants (feuille, menu, notification).
- Cible tactile : 48 × 48 px minimum, 8 px d'écart.
- Icônes : Lucide, trait 1,5, 20 px (24 dans la navigation), couleur du texte courant.

## 5. Mouvement

- Durées : 120 ms (survol, appui), 200 ms (apparition, changement d'étape), 280 ms (feuille basse). Courbe `cubic-bezier(0.2, 0, 0, 1)`.
- Uniquement opacité et translation (8 px au plus). Pas de rebond ni de rotation.
- Confirmation de réussite : une coche qui se trace en 280 ms, une seule fois.
- `prefers-reduced-motion` : tout est remplacé par un fondu de 1 ms.

## 6. Composants (`src/web/ui/`)

Chaque composant gère ses états : repos, survol, focus visible, appui, désactivé, chargement, erreur. Focus : contour 2 px `primary`, décalé de 2 px.

| Composant | Spécification |
|---|---|
| `Button` | Variantes `primary` (fond `primary`, texte blanc), `secondary` (contour `border-strong`, fond `surface`), `quiet` (texte `primary`), `danger`. Hauteur 52 (principal) ou 44. Un seul `primary` par écran. En chargement : libellé conservé + indicateur, largeur fixe. |
| `ActionCard` | Grande carte cliquable de l'accueil : titre à empattements 24, sous-titre, icône fine, fond `sage` ou `blush`. Toute la surface est cliquable. |
| `Card` | Fond `surface`, bordure, rayon 16. Jamais de carte dans une carte. |
| `Field` | Libellé toujours visible au-dessus, aide en dessous, erreur à la place de l'aide (`danger` + icône). Contour `border-strong`. |
| `PhoneField` | Formatage en direct, accepte `06…`, `+33…`, espaces et points ; affiche le format normalisé une fois valide. |
| `MessageField` | Zone de texte unique, compteur discret « 132 / 160 · 1 SMS », bouton « Insérer » pour les variables affichées en pastilles lisibles (« Prénom de l'enfant »), jamais de syntaxe technique. |
| `Chip` | Filtres, variables, destinataires sélectionnés. Sélectionné : fond `sage`, texte `text`. |
| `StatusBadge` | Pastille + libellé : Programmé (`sand`), En cours (`sage`), Accepté (contour `primary`), Distribué (fond `primary`, texte blanc), Échec (`danger-bg`, texte `danger`), Annulé (contour `border-strong`), Simulé (`blush`), À vérifier (`warning-bg`). |
| `Sheet` | Feuille basse sur mobile, fenêtre centrée de 480 px sur ordinateur ; même composant. Élément natif `<dialog>`. Fermeture par geste, Échap, clic extérieur. |
| `Stepper` | Trois points au plus, libellé de l'étape en cours, retour sans perte de saisie. |
| `SlotGrid` | Grille de créneaux : boutons de 48 px, heure en `tabular-nums`, regroupés par jour. Pris : masqué côté parent, barré côté enseignant. |
| `Toast` | Retour immédiat en bas, 4 s, avec « Annuler » quand l'action est réversible. Zone `aria-live`. |
| `EmptyState` | Une phrase, un bouton. Jamais d'écran vide sans action suivante. |
| `SimulationBanner` | Bandeau fin `sand` en haut : « Simulation — aucun SMS n'est réellement envoyé ». |
| `BottomNav` / `SideNav` | Cinq entrées : Accueil, Contacts, Agenda, Historique, Réglages. Icône + libellé. Actif : icône et texte `primary`, trait fin au-dessus. |
| `ListRow` | Ligne de 64 px : titre, sous-titre, méta à droite. Séparateur `border`. |
| `Skeleton` | Blocs `sand` à 60 % d'opacité, sans scintillement agressif. |

Chaque nouveau composant est ajouté à la page `/_ui` (galerie interne, environnement `dev` uniquement).

## 7. Mise en page

- **Mobile d'abord.** Moins de 768 px : une colonne, navigation basse fixe, action principale dans une barre collante en bas (zone du pouce, `env(safe-area-inset-bottom)`).
- 768 px et plus : navigation latérale de 220 px, contenu centré.
- 1024 px et plus : listes en deux panneaux (liste + détail) pour Contacts, Agenda, Historique.
- L'en-tête ne contient que le logo et, à droite, l'accès à l'école ou au mode démonstration. Pas de menu « hamburger ».
- L'administration de l'école se trouve dans Réglages. Le super administrateur a un espace séparé `/admin`, sobre, même design system.

## 8. Règles zéro friction (à cocher pour chaque écran)

1. Une seule action principale visible.
2. Trois décisions au plus par étape.
3. Tout champ dont la valeur est connue ou devinable est prérempli (dernière classe, dernier horaire, dernier modèle, rappels par défaut).
4. Les options avancées sont repliées derrière « Plus d'options ».
5. Les brouillons sont enregistrés à chaque frappe et restaurés sans question.
6. Aucune confirmation, sauf avant un envoi qui consomme des crédits ou une suppression définitive. Ailleurs : action immédiate + « Annuler » dans la notification.
7. Une erreur dit ce qui s'est passé et comment corriger, à côté du champ concerné, sans effacer la saisie.
8. Une réussite n'est affichée qu'après la réponse du serveur.
9. Pas de tutoriel, pas d'infobulles en cascade. L'écran vide explique l'étape suivante.
10. Le coût en crédits est visible avant de valider, jamais découvert après.
11. Tout objet s'ouvre et se modifie en un geste depuis l'endroit où il apparaît.
12. Les parents ne créent jamais de compte et ne saisissent rien quand le lien est individuel.

Objectifs mesurables : programmer un SMS courant en moins d'une minute, créer une campagne de rendez-vous en moins de deux minutes, réserver côté parent en trois gestes.

## 9. Voix

- Vouvoiement, phrases courtes, verbes d'action. Ton chaleureux et simple.
- Boutons : verbe + objet (« Envoyer à 24 familles », « Ouvrir les réservations »). Le bouton final reprend le nombre réel.
- Vocabulaire : « message » (pas « campagne SMS »), « rendez-vous », « familles », « crédits », « plus tard » (pas « planifier »), « créneau ».
- Mots bannis de l'interface : segment (dire « SMS »), encodage, Unicode, jeton, job, synchronisation, erreur 500.
- Exemples :
  - Dépassement : « Ce message compte pour 2 SMS par famille. Raccourcissez-le de 14 caractères pour n'en utiliser qu'un. »
  - Caractère coûteux : « Le caractère « ê » réduit la place disponible. Simplifier les accents ? »
  - Solde insuffisant : « Il vous manque 6 crédits pour cet envoi. »
  - Créneau pris : « Ce créneau vient d'être réservé. Voici ceux qui restent. »
  - Expéditeur : « Les familles ne peuvent pas répondre à ce SMS. »

## 10. Plans d'écran

**Connexion** — fond `bg`, logo centré, signature, un bouton « Se connecter ». Rien d'autre.

**Accueil** — salutation à empattements (« Bonjour Claire »), deux `ActionCard` empilées (côte à côte à partir de 768 px) : « Envoyer un message — Maintenant ou plus tard. » et « Organiser un rendez-vous — Créez vos rendez-vous et leurs rappels. » Puis trois lignes discrètes : prochain rendez-vous, prochains messages programmés, solde de crédits.

**Envoyer un message** — trois étapes.
1. *À qui ?* Recherche, classes et groupes en pastilles, liste d'élèves. Compteur vivant « 24 familles ». Création de groupe en place.
2. *Quel message ?* `MessageField`, modèles en un geste, aperçu réel pour une famille, compteur.
3. *Quand ?* Trois choix : Maintenant · Plus tard · Selon un événement. Le récapitulatif (destinataires, aperçu, crédits utilisés, solde restant) est sur ce même écran, au-dessus du bouton final.

**Organiser un rendez-vous** — premier choix : « Je fixe le rendez-vous » ou « Les familles choisissent ».
- Mode A : famille → date et heure → rappels (trois interrupteurs préactivés) → valider.
- Mode B : intitulé, dates, de… à…, durée (pastilles 10 / 15 / 20 / 30 min) → aperçu immédiat des créneaux, retirables d'un geste → « Ouvrir les réservations » → écran de partage : copier le lien, partager, envoyer par SMS (coût affiché).

**Page parent** — sans navigation. Nom de l'école, « Rendez-vous avec Mme Martin », intitulé, puis jours et créneaux. Un geste sur un créneau, un bouton « Confirmer ». Page de confirmation : coche, date en grand, lieu, « Ajouter à mon agenda », « Modifier », « Annuler ». Aucune autre famille n'apparaît jamais.

**Agenda** — bascule Aujourd'hui · Semaine · Liste, filtres en pastilles (Rendez-vous, Messages, Réservations). Un geste ouvre la feuille de modification.

**Historique** — liste datée, `StatusBadge`, détail en feuille (destinataires, prévu, effectif, crédits, motif), bouton « Réutiliser ».

**Contacts** — recherche en tête, pastilles de classe et de groupe, bouton « Ajouter », entrée « Importer une liste » (dépôt → correspondance des colonnes → aperçu avec erreurs et doublons signalés → valider).

**Réglages** — préférences, rappels par défaut, modèles, crédits, « Donner mon avis », déconnexion ; pour la direction : « Mon école » (enseignants, classes, crédits).

## 11. Accessibilité

WCAG 2.2 AA : contrastes du §2, focus toujours visible, navigation complète au clavier, libellés associés aux champs, `aria-live` pour notifications et compteurs, cibles de 48 px, zoom à 200 % sans perte, `lang="fr"`, respect de `prefers-reduced-motion`. Contrôle automatique (axe) dans les tests de bout en bout.
