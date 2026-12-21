# Student Handoff & Transfer Guide

This repository is engineered for clean ownership transfer to a student or educator. There are **no hardcoded personal API keys, team IDs, project IDs, or proprietary CDN links** anywhere in the codebase.

---

## 1. Prerequisites

- **Node.js 22+** (LTS) and **pnpm 10+** (`corepack enable` or `npm i -g pnpm`)
- A free **GitHub** account (to fork or push your own copy)
- A free **Vercel** Hobby account (for hosting + serverless `/api/*` functions)
- A free **Neon** Postgres database (can be provisioned directly inside Vercel Marketplace in one click)

---

## 2. Transferring Repository Ownership

Option A — **GitHub Transfer / Fork:**
1. Transfer the GitHub repository to the student's GitHub account (Settings → Danger Zone → Transfer), or have the student fork/clone it into their own repository.
2. Verify no `.env` or `.env.local` files exist in git history (`.gitignore` excludes them by default).

Option B — **Fresh Git Import:**
```bash
git clone <source-repo-url> ap-phys-virtual-lab
cd ap-phys-virtual-lab
git remote set-url origin <student-github-repo-url>
git push -u origin main
```

---

## 3. Running Locally (Zero-Config Offline Mode)

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173`. Even without a database configured, the app runs completely—progress, prompt predictions, and custom parameter presets are cached in `localStorage`.

---

## 4. Connecting Neon Postgres & Deploying to Vercel

### Step A: Deploy to Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
2. Vercel auto-detects `vercel.json` (Framework: **Vite**, Build Command: `pnpm build`, Output Directory: `dist`).
3. Click **Deploy**.

### Step B: Attach Neon Postgres via Vercel Marketplace
1. In your Vercel project dashboard, open the **Storage** tab → **Create Database** → select **Neon (Serverless Postgres)**.
2. **Confirm your target Neon organization** before creating or linking the database (this repo ships completely org-agnostic with zero hardcoded Neon orgs).
3. Link the Neon database to **Production**, **Preview**, and **Development** environments. Vercel automatically injects `DATABASE_URL` into your project environment variables.

### Step C: Initialize Database Tables
Pull your environment variables (or copy `DATABASE_URL` from the Neon/Vercel dashboard into `.env.local`) and run the idempotent migration script once:

```bash
cp .env.example .env.local
# Edit .env.local and paste your Neon DATABASE_URL
pnpm db:migrate
```

> **Note:** The `/api/progress` and `/api/presets` Vercel Functions also auto-ensure tables exist on first write if needed, and `db/schema.sql` can alternatively be pasted directly into the **Neon SQL Editor**.

### Step D: Verify Live Cloud Sync
Visit `https://<your-project>.vercel.app/api/health`. You should see:
```json
{
  "ok": true,
  "storage": "neon-postgres",
  "databaseConnected": true
}
```

---

## 5. Auditing & Extending the Lab

| Command | Purpose |
|---|---|
| `pnpm dev` | Start local Vite dev server (HMR) |
| `pnpm test` | Run Vitest analytical physics verification suites |
| `pnpm typecheck` | Strict TypeScript check across frontend & Vercel API |
| `pnpm build` | Production bundle verification |
| `pnpm db:migrate` | Apply `db/schema.sql` to `DATABASE_URL` |
| `pnpm ced:export` | Regenerate `docs/ced-alignment-table.{json,csv}` & `docs/ced-coverage-report.md` |

### Reviewing Curriculum Alignment
- Open `/audit` inside the running app, or inspect:
  - `docs/ced-alignment-table.csv` (spreadsheet-ready for teachers/auditors)
  - `docs/ced-alignment-table.json` (structured programmatic reference)
  - `docs/ced-coverage-report.md` (every AP Physics 1 & 2 CED topic from `1.1` through `15.8`)

### Student Sync ID (Cross-Device Without Login)
Click the **Sync Status** pill in the top navigation bar to copy your anonymous Student Sync ID or paste an existing Sync ID on another device to restore your Thought Map progress, Lab Prompt answers, and saved experiment presets from Neon Postgres.
