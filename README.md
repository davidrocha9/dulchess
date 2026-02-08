# ♟️ Dulchess (MVP)

**Dulchess** is a free, fully client‑side web app that helps chess players improve by reviewing their own Chess.com games and turning their mistakes into personalized puzzles.

Everything runs in the browser. No accounts. No backend. No data leaves your device.

---

## ✨ MVP Scope (Intentional Simplicity)

This README describes the **MVP only**. Anything not listed here is explicitly out of scope for now.

The goal of the MVP is:

> _Import games → review them with engine help → practice puzzles from your own mistakes._

---

## 🚀 Core Features

### 1. Import Chess.com Games

- Input a **Chess.com username**
- Fetch recent public games via Chess.com’s Published‑Data API
- Default: last 1–3 months of games
- Cache games locally (IndexedDB)

Each game shows:

- Opponent
- Result (win/loss/draw)
- Time control (bullet/blitz/rapid/daily)
- Date played
- Player color (white/black)

---

### 2. Game Replay

- Interactive chessboard
- Move list with navigation
- Scrubber (start / back / forward / end)
- Board flip (white/black)
- Copy FEN / PGN

Replay works **without analysis** and loads instantly once games are imported.

---

### 3. Client‑Side Game Analysis

- Opt‑in: user clicks **Analyze Game**
- Stockfish runs **locally in a Web Worker** (WASM)
- Fast preset only (MVP)

For each user move:

- Engine best‑move evaluation
- Played‑move evaluation
- Eval difference (centipawns)

Moves are labeled as:

- Inaccuracy
- Mistake
- Blunder

UI elements:

- Eval bar
- Move list markers
- Jump‑to‑mistake shortcuts

Analysis results are cached locally.

---

### 4. Puzzle Generation From Mistakes

- Generate puzzles from analyzed games
- Only from the **user’s own mistakes**

Puzzle type (MVP):

- **Best move** puzzles (single move)
- Prompt: _“Find the best move for White / Black”_

Each puzzle includes:

- Position (FEN)
- Side to move
- Engine best move
- Short engine line (PV)

Puzzles are stored locally and reusable.

---

### 5. Training Mode (Simple Loop)

- Start a training session (e.g. 5 puzzles)
- Solve puzzles one by one
- Immediate feedback:

  - Correct / Incorrect

- Reveal best move + engine line

Progress tracking (local):

- Attempts
- Correct / incorrect
- Simple accuracy stat

No advanced spaced repetition in MVP.

---

## 🎨 Light & Dark Mode

- Supports **Light and Dark themes**
- Theme toggle in UI
- Uses system preference by default
- Persisted locally

---

## 🧱 Tech Stack

- **Framework:** React + TypeScript
- **Bundler:** Vite
- **Styling:** Tailwind CSS
- **Chess logic:** chess.js
- **Board UI:** chessground
- **Engine:** Stockfish (WASM) in Web Worker
- **Storage:** IndexedDB (Dexie)
- **Hosting:** Vercel (static)

---

## 🗂️ Project Structure (MVP)

```
src/
  pages/
    Home.tsx        // username input
    Games.tsx       // game list
    Game.tsx        // replay + analysis
    Train.tsx       // puzzle training
  components/
    Board.tsx
    MoveList.tsx
    EvalBar.tsx
  lib/
    chess/
    api/
    analysis/
    puzzles/
  workers/
    stockfish.worker.ts
  store/
    db.ts
```

---

## 📦 Data Storage (Local Only)

Stored in IndexedDB:

- Imported games (PGN + metadata)
- Analysis results (per move)
- Generated puzzles
- Puzzle attempts
- Theme preference

Users can clear all data at any time.

---

## 🔒 Privacy & Legal Notes

- No accounts
- No tracking
- No server‑side storage
- Uses public Chess.com game data only
- Not affiliated with Chess.com
- Uses Stockfish (GPL‑licensed engine)

---

## ❌ Explicitly Out of Scope (For Now)

- Payments / subscriptions
- User accounts or login
- Cloud sync
- Multi‑engine support
- Advanced puzzle themes
- Social or sharing features
- Commentary or coaching text
- Opening explorer

---

## ✅ Definition of MVP Completion

The MVP is considered **done** when:

- A user can import their Chess.com games
- Replay any game smoothly
- Analyze a game locally
- Generate puzzles from mistakes
- Train on those puzzles
- Use the app comfortably in light or dark mode

---

## 🧠 Philosophy

Dulchess focuses on **learning from your own games**, not grinding generic puzzles.

Simple. Local. Honest.
