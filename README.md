# SRM-TTA Stock — Gestion du Stock Électrique

Application ERP interne pour la **Société Régionale Multiservices – Tanger-Tétouan-Al Hoceïma (SRM-TTA)**.

Elle couvre le stock principal, les dépôts d’agences, les articles (quantité ou n° de série), les transferts, les inventaires, les codes-barres et les rapports PDF/Excel.

## Stack

- Next.js 16 (App Router) + TypeScript + React 19
- Tailwind CSS 4 + shadcn/ui
- Supabase (PostgreSQL, Auth, Storage, RLS, RPC)
- React Hook Form + Zod
- Recharts, ExcelJS, jsPDF, ZXing

## Prérequis

1. Compte [Supabase](https://supabase.com)
2. Node.js 20.9+
3. Variables d’environnement (voir `.env.example`)

## Configuration Supabase

```bash
cp .env.example .env.local
# Renseigner NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# SUPABASE_SERVICE_ROLE_KEY (serveur uniquement)
```

Appliquer les migrations :

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Ou coller / exécuter les fichiers SQL de `supabase/migrations/` dans le SQL Editor Supabase, dans l’ordre.

Les seeds créent :

- Dépôt principal `DEP-PRINCIPAL`
- Agences Tanger / Tétouan / Al Hoceïma + dépôts
- Catégories et sous-catégories électriques
- Attributs techniques compteurs
- Un fournisseur exemple

## Premier administrateur

1. Créer un utilisateur dans Supabase Auth (Dashboard → Authentication), ou via l’app après bootstrap.
2. Lui attribuer le rôle ADMIN :

```sql
insert into public.user_roles (user_id, role)
values ('USER_UUID', 'ADMIN');
```

L’inscription publique est désactivée (`enable_signup = false`). Les comptes sont créés par un administrateur depuis **Utilisateurs**.

## Développement

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000) — redirection vers `/connexion`.

## Scripts utiles

| Script | Description |
|--------|-------------|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build production |
| `npm run lint` | ESLint |
| `npm run db:push` | Pousser les migrations Supabase |

## Modules

- Tableau de bord (KPIs + graphiques)
- Stock / réception / sortie / ajustement
- Articles & catégories configurables
- Équipements sérialisés + scan code-barres
- Mouvements immuables (historique)
- Workflow de transferts (brouillon → réception)
- Inventaires physiques
- Rapports Excel / PDF
- Utilisateurs, rôles, accès dépôts
- Journal d’audit & notifications

## Sécurité

- Auth Supabase + `proxy.ts` (session)
- RLS sur toutes les tables
- Opérations stock critiques via RPC PostgreSQL (`SECURITY DEFINER`)
- Clé `service_role` uniquement côté serveur (`lib/supabase/admin.ts`)
- Pas de stock négatif (contraintes + RPC)

## Structure

```
app/(auth)/connexion
app/(dashboard)/...
components/
lib/supabase|actions|data|reports|auth
supabase/migrations/
types/database.ts
```

## Langue

Interface par défaut en **français**. L’architecture (libellés centralisés dans `lib/constants.ts`) permet d’ajouter plus tard l’arabe (RTL) et l’anglais.
