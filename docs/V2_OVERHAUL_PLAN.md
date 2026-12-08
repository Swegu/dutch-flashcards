# Woordjes V2 — Production & Learning Overhaul Plan

> **Branch:** `v2/production-overhaul`  
> **Goal:** Evolve *Woordjes* from a single-instance self-hosted flashcard app into a **production-ready, multi-user Dutch learning platform** with a modern UI, deeper Dutch grammar/listening drills, a scalable database layer, and multi-user security.

---

## 1. Database Architecture & Recommendations

Currently, Woordjes uses local **SQLite (`better-sqlite3`)** with `LIKE '%...%'` queries. That works well for 1–10 users on one container, but hits limits for public multi-user deployments (single-writer lock, no full-text indexing, no multi-instance scaling, no managed backups).

### Database Options Compared

| Option | Best For | Pros | Trade-offs |
| :--- | :--- | :--- | :--- |
| **PostgreSQL + Drizzle ORM** *(Recommended for Production)* | Multi-user public app (50–100k+ users) or multi-container Docker | True concurrent writes, native `JSONB` + `GIN` indexes (replaces slow `LIKE '%"thema1"%'`), `pg_trgm` + `tsvector` instant fuzzy Dutch/English search, zero-downtime migrations, easy managed hosting (Neon, Supabase, RDS, Hetzner). | Requires running a Postgres container/service alongside the app. |
| **SQLite + Litestream / Turso (libSQL)** | Lightweight self-hosted / family & small classrooms (<50 users) | Zero-ops single file, sub-millisecond reads, continuous S3 backups via Litestream, optional edge replicas with Turso. | Single-writer concurrency ceiling; weaker fuzzy search than Postgres `pg_trgm`. |
| **Supabase (Managed Postgres)** | Fast SaaS launch with minimal backend ops | Managed Postgres + built-in Auth (OAuth, magic links, password reset), Row-Level Security (RLS), and Storage for audio clips. | Vendor lock-in if using Supabase Auth/Edge Functions heavily. |
| **Redis / Valkey** *(Optional sidecar)* | High-traffic production | Distributed rate limiting, fast session store, daily leaderboards (`ZSET`), and background dictionary import job queues (BullMQ). | Extra service; unnecessary under ~500 daily active users. |

### Recommended Path
- **Primary DB:** **PostgreSQL 16** with **Drizzle ORM** (type-safe SQL, lightweight, zero magic, clean migration files).
- **Schema Improvements:**
  - Normalize `words_themas`, `words_topics`, and `word_forms` into proper join tables (or indexed `JSONB` / `TEXT[]` with `GIN` indexes) instead of `LIKE '%"slug"%'` full-table scans.
  - Add `pg_trgm` trigram indexes on `words.word` and `words.glosses` for typo-tolerant instant search.
  - Add a `word_audio` column/table (Wiktionary OGG/MP3 URLs from `kaikki.org` + cached TTS clips).
  - Add `roles` (`learner`, `moderator`, `admin`), `review_logs` (immutable review history for analytics & FSRS optimization), and `decks` / `books` tables.

---

## 2. Learning New Dutch Language Skills (Beyond Vocabulary Cards)

Single-word translation is only 30% of learning Dutch. V2 expands into **6 interactive Dutch learning modules** using data already available from Wiktionary (`kaikki.org`) + curated NT2 rules:

### A. Verb Conjugation & Tense Trainer (`Werkwoorden`)
- Drill **Presens** (*ik loop, jij loopt*), **Imperfectum** (*liep*), **Perfectum** (*heb/ben gelopen*), and **hebben vs. zijn** auxiliary selection.
- Dedicated practice for **separable verbs (`scheidbare werkwoorden`)** like *opbellen* → *"Ik **bel** je morgen **op**"* and **irregular verbs** (*zijn, hebben, gaan, komen, zien, weten*).
- Wiktionary's `kaikki.org` extract already includes structured `forms` tags (`past`, `participle`, `singular`, `plural`) that `src/import.js` can parse into a `verb_conjugations` table.

### B. `de` / `het` Rules, Plurals & Diminutives
- **Smart Rule Hints** on every noun card after flipping (e.g., *"Ends in `-heid` → always `de`"*, *"Diminutive `-je` → always `het`"*, *"2-syllable `ge-/be-/ver-` → usually `het`"*).
- **Plural (`meervoud`) & Diminutive (`verkleinwoord`) drills**: practice `-en` vs `-s` plurals (*tafel → tafels*, *boek → boeken*, vowel doubling/halving like *boom → bomen*, *man → mannen*) and `-je / -tje / -pje / -etje`.

### C. Sentence Builder & Cloze (Fill-in-the-Blank)
- **Cloze Context Cards**: Hide the target word in its Dutch example sentence (*"Ik ____ elke dag naar mijn werk."*) so learners acquire words in real syntax.
- **Word Order (`Woordvolgorde`) Drills**: Tap-to-order sentence tiles practicing Dutch **V2 rule**, **Time–Manner–Place**, **inversion** (*"Morgen ga ik..."*), and **subordinate clauses** (*omdat, dat, als* sending the verb to the end).

### D. Audio Listening & Pronunciation
- **Native Audio Playback**: Import Wiktionary `.ogg`/`.mp3` pronunciation URLs directly from `kaikki.org` (`sounds[].ogg_url`), with Web Speech API (`nl-NL`) or self-hosted Piper TTS as fallback.
- **Listening Mode (`🎧 Dictation`)**: Hear a Dutch word or sentence and type what you hear—huge boost for Dutch vowel distinctions (`ui`, `eu`, `oe`, `ij/ei`, `aa/a`, `oo/o`).

### E. Multi-Book & NT2 Exam Curriculum
- Expand the `BOOKS` architecture beyond *De Opmaat* (`A1–A2`) to support:
  - **De Sprong** (`A2 → B1`)
  - **De Finale** (`B1 → B2`)
  - **Inburgering / NT2 Programma I & II** core wordlists
  - **User Custom Decks** (import CSV/Anki `.apkg` or create personal word lists from real-life encounters).

### F. Upgrade SRS from Fixed Leitner Boxes to FSRS
- Replace the fixed 7-box schedule (`0, 1, 3, 7, 14, 30, 60` days) with **FSRS (`ts-fsrs`)**:
  - Tracks per-card **Stability (`S`)**, **Difficulty (`D`)**, and **Retrievability (`R`)**.
  - Adapts intervals to each learner's actual memory curve (20–30% fewer reviews for the same retention rate).
  - Adds a 4-button rating scale (**Again / Hard / Good / Easy**) with live next-review interval previews (`10m`, `1d`, `4d`, `12d`).

---

## 3. Major UI / UX Overhaul

### Visual & Interaction Design
- **Frontend Stack Upgrade**: Move from a single 1,900-line vanilla `app.js` file to a clean modular TypeScript frontend (**Vite + Preact/React or SvelteKit + Tailwind CSS**) while keeping bundle size tiny and PWA-fast.
- **3D Card Flip & Mobile Swipe Gestures**: Smooth spring-physics card flips; swipe left (**Again**), swipe right (**Good**), swipe up (**Easy**) on mobile touchscreens.
- **Onboarding & Placement Check**: 2-minute interactive onboarding for new users: pick your goal (*Inburgering*, *Coursebook*, *Daily Conversation*), optional quick CEFR placement check, and set your daily pace.
- **Audio & Pronunciation Controls**: One-tap speaker button (`🔊`, shortcut `A`), slow-speed playback (`0.75x`), and phonetic breakdown.
- **Rich Progress & Analytics**:
  - GitHub-style **365-day study heatmap** (replaces 7-day-only bar chart).
  - Retention rate curve, CEFR readiness meter, `de`/`het` mastery breakdown by rule category, and "Hardest Words (Leeches)" list.
- **Social & Classroom Features (Optional / Toggleable)**:
  - **Study Groups / Classrooms**: Teachers or friend groups can share a class code, assign a weekly Thema, and track group streaks.
  - **Weekly Friendly Leaderboard** (opt-in for privacy).
  - **Public / Shareable Progress Badges**.

---

## 4. Production-Ready Multi-User Hardening

### Security & Roles
- **Role-Based Access Control (RBAC)**:
  - `learner`: personal study, personal skips, can flag cards.
  - `moderator` / `admin`: can approve global skips, edit word glosses/articles, manage users, and trigger dictionary refreshes. *(Fixes the current limitation where any user can globally skip words for everyone.)*
- **Auth & Account Lifecycle**:
  - Email (optional) + password reset flow, OAuth2 / OIDC login (Google / GitHub / Authentik for self-hosters), and session management ("Log out all devices").
  - **Rate Limiting** (`express-rate-limit` / Redis) on `/api/login`, `/api/register`, and `/api/search`.
  - **HTTP Security Headers** (`helmet`, strict `CSP`, `SameSite=Lax`, CSRF token protection).
  - **Data Portability**: Export/import personal progress as JSON or CSV (GDPR-friendly + account deletion).

### Reliability, Observability & DevOps
- **Automated Testing**:
  - **Vitest** unit & API integration tests (SRS math, typing evaluator, auth, 4-track card selection, migrations).
  - **Playwright** E2E tests covering desktop + mobile viewports.
- **Observability**:
  - Structured JSON logging (`pino`), request IDs, `/api/health` (liveness) & `/api/ready` (DB + dictionary readiness), and optional Prometheus `/metrics` endpoint.
- **Deployment & Scaling**:
  - Production `docker-compose.prod.yml` with **App + PostgreSQL 16 + Caddy (auto-HTTPS) + automated daily `pg_dump` backup container**.
  - Decoupled dictionary importer worker (runs as a background job/CLI command without blocking web workers).

---

## 5. Phased Implementation Roadmap

| Phase | Focus | Key Deliverables |
| :--- | :--- | :--- |
| **Phase 1: Production Hardening** | Make the current app safe for public multi-user hosting | RBAC (`admin`/`moderator`/`learner`), rate limiting, `helmet`, structured logging, Vitest + Playwright test suite, GDPR export/delete. |
| **Phase 2: Database & FSRS Engine** | Scale storage & upgrade memory scheduling | PostgreSQL + Drizzle ORM migration (with SQLite-to-Postgres migration script), `pg_trgm` fuzzy search, `ts-fsrs` spaced repetition + `review_logs`. |
| **Phase 3: Deep Dutch Learning** | Go far beyond single-word flashcards | Audio playback (Wiktionary OGG + TTS), Verb Conjugation trainer, Cloze sentence cards, `de`/`het` rule hints, Plural/Diminutive drills, *De Sprong* (B1) & custom decks. |
| **Phase 4: Next-Gen UI & Social** | Delightful daily habit experience | Modular TypeScript/Vite frontend, swipe gestures, 365-day heatmap, onboarding placement quiz, opt-in classrooms & leaderboards. |
