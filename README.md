<div align="center">

# 🇳🇱 Woordjes — Dutch Flashcards

**A self-hosted Dutch vocabulary & `de / het` trainer with 4 Study Tracks, *De Opmaat* coursebook Thema’s, CEFR (`A1`–`C2`) progression, spaced repetition, and typing practice.**

[![Docker Image](https://github.com/Swegu/dutch-flashcards/actions/workflows/docker.yml/badge.svg)](https://github.com/Swegu/dutch-flashcards/actions/workflows/docker.yml)
[![CI](https://github.com/Swegu/dutch-flashcards/actions/workflows/ci.yml/badge.svg)](https://github.com/Swegu/dutch-flashcards/actions/workflows/ci.yml)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue.svg)](LICENSE)

</div>

---

## ✨ Features

### 4 Study Tracks (Zero Conflicting Filters)
Switch seamlessly between four dedicated tracks—saved per account and synced across desktop and mobile:

| Track | Best for | How it works |
| :--- | :--- | :--- |
| **🔀 Smart Mix** | Daily learners following a coursebook | Blends your active *De Opmaat* Thema with general CEFR-level Dutch words (`70/30`, `50/50`, or `30/70`), clearly tagged `📖 Book` vs `🎓 General`. |
| **📖 Book (*De Opmaat*)** | Chapter-by-chapter NT2 textbook study | All 9 *De Opmaat* Thema’s (`1,913` unique words) with authoritative `de` / `het` / `het, de` articles, textbook-first glosses, and **Auto Thema (`Thema 1 → 9`)** progression. |
| **🎓 CEFR Levels (`A1`–`C2`)** | Broad vocabulary building by difficulty | Full Dutch dictionary classified into `A1`–`C2` (`Auto A1 → C2` or pinned level), optional Topic packs, and **Smart Shuffle**, **True Random**, or **Frequency Rank** ordering. |
| **🎲 Random Discovery** | Serendipitous discovery & testing yourself | Pure random Dutch words (`ORDER BY RANDOM()`) across selectable difficulty bands (`All`, `A1–A2`, `B1–B2`, `C1–C2`). |

### Core Learning Tools
- **📅 Daily Learn Pattern**: 3-stage interleaved sessions combining **Due Reviews** (`🔄`), **Daily New Words** (`🌱`), and **Consolidation** (`🧠`). Includes Casual (`5/15`), Regular (`10/30`), Intensive (`20/60`), or custom daily targets, day streaks (`🔥`), `+50` daily completion bonus, and a 7-day history inspector.
- **⌨️ Flashcards + Typing Mode + `de / het` Mastery**:
  - **Flashcards**: Quick `de` (`D`) / `het` (`H`) article quiz buttons right on noun card fronts.
  - **Type Word**: Translate from English with `de` / `het` pills, forgiving matcher (parentheses, slashes, accents), progressive hints (`💡`), and partial-credit feedback when spelling is right but the article is wrong.
  - **🏷️ de/het Nouns filter** & dedicated **`de / het` accuracy tracking** in Progress.
- **🧠 Spaced Repetition & Priority Queue**: 7 Leitner boxes (`0, 1, 3, 7, 14, 30, 60` days) with High/Normal/Low review priority, server-side **Undo (`Z`)**, instant search (`/`), and **Flagged Cards (`🚩`)** review drawer.
- **📚 Open-Data Dictionary Enrichment**: *De Opmaat* Thema 1–9 words are ready immediately on startup; background import enriches the full Dutch vocabulary with frequency ranks, lemmatized inflections, IPA, example sentences, and FreeDict cross-checks.
- **📱 Responsive PWA**: Sidebar layout on desktop, bottom navigation & bottom-sheet modals on mobile, installable PWA with dark/light/auto themes.

---

## 🚀 Quick Start

### Option 1: Prebuilt Docker Image (Recommended — `amd64` & `arm64`)
Run in an empty directory (no git clone or build required):

```bash
curl -fsSL -o docker-compose.yaml https://raw.githubusercontent.com/Swegu/dutch-flashcards/main/docker-compose.example.yaml
docker compose up -d
```

Open **http://localhost:3000**, create an account, and start learning immediately while the full Dutch dictionary enriches in the background.

Update later:
```bash
docker compose pull && docker compose up -d
```

### Option 2: Build Locally with Docker Compose
```bash
git clone https://github.com/Swegu/dutch-flashcards.git
cd dutch-flashcards
cp .env.example .env   # optional
docker compose up -d --build
```

### Option 3: Bare Node.js (`>= 20`)
```bash
git clone https://github.com/Swegu/dutch-flashcards.git
cd dutch-flashcards
npm ci
npm start
```

---

## ⚙️ Configuration

Copy [`.env.example`](.env.example) to `.env` (or pass environment variables in `docker-compose.yml`):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP port the server listens on. |
| `DATA_DIR` | `./data` (`/data` in Docker) | Directory for the SQLite database (`app.db`). |
| `ALLOW_REGISTRATION` | `true` | Set to `false` after creating your accounts to disable new sign-ups. |
| `WORD_LIMIT` | `0` | Maximum words to import (`0` = all ranked and unranked Wiktionary Dutch lemmas). Changing this refreshes the word list on next start while preserving accounts and progress. |
| `FREQ_URL` | `hermitdave/FrequencyWords` | Optional override for the Dutch frequency list URL. |
| `DICT_URL` | `kaikki.org` | Optional override for the Dutch Wiktionary JSONL extract URL. |
| `FREEDICT_URL` | `freedict/fd-dictionaries` | Optional override for the FreeDict `nld-eng` TEI cross-check URL. |

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` / `Enter` | Flip flashcard (or focus typing input / confirm suggested rating) |
| `D` / `H` | Guess **`de`** or **`het`** on noun flashcards |
| `1` / `2` / `3` | Rate **Again** / **Good** / **Easy** |
| `Z` | Undo last rating |
| `/` | Open instant Dutch/English search |
| `R` | Report an incorrect card |
| `Esc` | Close modal or cancel report |

---

## 🌐 Running Behind a Reverse Proxy

Proxy traffic to port `3000` and forward `X-Forwarded-Proto` so session cookies are automatically marked `Secure` over HTTPS.

<details>
<summary><b>Caddy example</b></summary>

```caddy
woordjes.example.com {
    reverse_proxy localhost:3000
}
```
</details>

<details>
<summary><b>Nginx example</b></summary>

```nginx
server {
    listen 443 ssl http2;
    server_name woordjes.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
</details>

---

## 🗂️ Project Layout

```text
src/
  server.js        Express API, auth, 4-track card engine, SRS, daily plan, stats, reports
  db.js            SQLite schema, migrations, CEFR level classifier, Thema seeder trigger
  themas.js        De Opmaat Thema 1–9 word lists, BOOKS metadata, de/het parser, DB seeder
  import.js        Background dictionary import, lemmatization, FreeDict cross-check, topics
public/
  index.html       Responsive app shell (desktop sidebar + mobile topbar/bottom-nav)
  app.js           SPA state, 4-track controls, flashcards, typing evaluator, curriculum, stats
  style.css        Light/dark/auto theme styles and animations
  sw.js            PWA Service Worker (network-first with offline fallback)
  manifest.json    Web App Manifest
Dockerfile         Multi-arch (amd64/arm64) Node 22 slim image with OCI labels & healthcheck
docker-compose.yml Local build compose file
docker-compose.example.yaml  Prebuilt GHCR compose file
```

---

## 📖 Data Sources & License

- **Frequency ranking**: [`hermitdave/FrequencyWords`](https://github.com/hermitdave/FrequencyWords) (Dutch 50k subtitle corpus)
- **Definitions, IPA, articles, inflections & examples**: Dutch Wiktionary extract via [`kaikki.org`](https://kaikki.org/)
- **Second-source cross-check**: [`FreeDict nld-eng`](https://github.com/freedict/fd-dictionaries)
- **Coursebook curriculum**: *De Opmaat* (NT2) Thema’s 1–9

Licensed under the [GNU General Public License v3.0](LICENSE).