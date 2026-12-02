# SRM Pilot

Application mobile-first de gestion de stock et opérations terrain pour la **Société Régionale Multiservices – Tanger-Tétouan-Al Hoceïma (SRM-TTA)**.

Elle gère le stock principal et les dépôts d’agences : catalogue articles (quantité ou n° de série), entrées / sorties / ajustements, transferts, inventaires, scan code-barres (caméra), et exports PDF / Excel.

**Interventions & ordres de mission** remplacent le publipostage Excel → Word : saisie mobile, modèles `.docx` officiels, génération Word (mise en page conservée) + PDF, historique et approbation. L’import Excel agents reste **optionnel**.

## Stack

| Couche | Techno |
|--------|--------|
| App | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui, Lucide, Sonner |
| Backend | Supabase (Auth, PostgreSQL, Storage, RLS, RPC) |
| Forms | React Hook Form + Zod |
| Scan | ZXing (`@zxing/browser`) |
| Reports | ExcelJS, jsPDF, Recharts |

## Prérequis

- Node.js **20.9+**
- Compte [Supabase](https://supabase.com)
- Variables d’environnement (voir `.env.example`)

## Installation

```bash
git clone <repo-url> astock
cd astock
cp .env.example .env.local
npm install
```

Renseigner au minimum dans `.env.local` :

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

> `SUPABASE_SERVICE_ROLE_KEY` est **serveur uniquement** (création d’utilisateurs, opérations admin). Ne jamais l’exposer au client.

### Base de données

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npm run db:push
```

Sinon, exécuter les fichiers de `supabase/migrations/` dans le SQL Editor Supabase, **dans l’ordre**.

Les seeds créent notamment :

- Dépôt principal `DEP-PRINCIPAL`
- Agences Tanger / Tétouan / Al Hoceïma + dépôts
- Catégories / sous-catégories électriques
- Attributs techniques compteurs
- Un fournisseur exemple

### Premier administrateur

1. Créer un utilisateur dans **Supabase Auth** (Dashboard → Authentication), ou via l’app une fois le bootstrap fait.
2. Attribuer le rôle `ADMIN` :

```sql
insert into public.user_roles (user_id, role)
values ('USER_UUID', 'ADMIN');
```

Voir aussi `supabase/seed_admin.sql`.

L’inscription publique est désactivée. Les comptes sont créés par un administrateur depuis **Utilisateurs**.

## Développement

```bash
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000) → redirection vers `/connexion`.

```bash
npm run build   # build production
npm run start   # servir le build
npm run lint    # ESLint
npm run db:push # pousser les migrations Supabase
npm run db:reset # reset local (destructif)
```

## Modules

| Module | Description |
|--------|-------------|
| Tableau de bord | KPIs et graphiques |
| Stock | Soldes par dépôt / état ; actions Entrée, Sortie, Ajustement |
| Articles | CRUD catalogue, modes quantité ou sérialisé, code-barres |
| Catégories | Catégories + sous-catégories groupées |
| Équipements | Unités avec n° de série |
| Mouvements | Historique immuable des transactions |
| Transferts | Workflow brouillon → approbation → transit → réception |
| Inventaires | Inventaires physiques et corrections |
| Scan | Recherche par code-barres / n° de série (caméra ou saisie) |
| Agences & dépôts | Organisation multi-sites |
| Fournisseurs | Référentiel fournisseurs |
| Rapports | Exports Excel / PDF |
| Utilisateurs | Comptes, rôles, accès dépôts |
| Paramètres | Configuration admin |

### Rôles

| Rôle | Libellé |
|------|---------|
| `ADMIN` | Administrateur |
| `STOCK_MANAGER` | Gestionnaire de stock |
| `AGENCY_MANAGER` | Responsable d’agence |
| `STOCK_OPERATOR` | Opérateur de stock |

### Mouvements & scan caméra

Sur **Entrée**, **Sortie**, **Transfert** et **Ajustement** :

- bouton **Scanner** pour lire un code-barres via la caméra (mobile) ou saisie manuelle ;
- correspondance sur le **barcode** article, puis sur la **référence** ;
- en réception sérialisée : **Scanner SN** pour empiler les n° de série.

La page `/scan` permet aussi d’ouvrir directement une entrée / sortie après un scan réussi.

Autoriser l’accès caméra dans le navigateur (HTTPS ou `localhost`).

## UX mobile

- Navigation bas d’écran sur mobile
- Sidebar desktop **offcanvas** (masquée complètement quand fermée)
- Formulaires avec CTA sticky au-dessus de la barre mobile
- Champs (inputs / selects / boutons) dimensionnés pour le tactile
- Dialogs en bottom sheet sur petit écran

## Sécurité

- Auth Supabase + protection de session (`proxy` / middleware)
- RLS sur les tables
- Opérations stock critiques via RPC PostgreSQL (`SECURITY DEFINER`)
- Pas de stock négatif (contraintes + RPC)
- Clé `service_role` uniquement dans `lib/supabase/admin.ts` (serveur)

## Structure du dépôt

```
app/
  (auth)/connexion          # Connexion
  (dashboard)/…             # Modules métier
components/
  barcode/                  # Scanner caméra réutilisable
  inventory/                # Formulaires Entrée / Sortie / Transfert / Ajustement
  categories/               # Gestion catégories groupées
  layout/                   # Sidebar, header, bottom nav
  ui/                       # shadcn/ui
lib/
  actions/                  # Server Actions
  data/                     # Requêtes / options
  supabase/                 # Clients browser / server / admin
  validations.ts
  constants.ts
supabase/migrations/        # Schéma + seeds
types/database.ts
```

## Déploiement

Projet prévu pour **Vercel** (variables d’environnement à aligner avec `.env.example` / dashboard Supabase).

Après déploiement, vérifier Auth redirect URLs et l’accès caméra (HTTPS requis hors localhost).

## Langue

Interface par défaut en **français**. Les libellés sont centralisés dans `lib/constants.ts` pour faciliter une future i18n (arabe RTL, anglais).

## Licence

Projet privé — usage interne SRM-TTA / empoverse.
