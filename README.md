# MINDGRID — AI-Powered Logic Puzzle Game

> *Navigate the neural grid. Outsmart the adaptive AI. Reach the target.*

![MINDGRID Banner](https://img.shields.io/badge/MINDGRID-v2.4.1-00e5ff?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTEyIDJMMiA3bDEwIDUgMTAtNS0xMC01ek0yIDE3bDEwIDUgMTAtNS0xMC01LTEwIDV6TTIgMTJsMTAgNSAxMC01LTEwLTUtMTAgNXoiLz48L3N2Zz4=)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

---

## Description

**MINDGRID** is a browser-based logic puzzle game where you navigate an AI-controlled grid to reach a glowing target node before the adaptive AI barriers block your path. With each move you make, the AI recalculates and repositions obstacles to intercept your optimal route — keeping the pressure on from level one.

Built entirely in vanilla HTML, CSS, and JavaScript with zero dependencies.

---

## Features

- **Cyber Neon UI** — Dark cyber theme with glowing cyan, yellow, and purple neon elements, animated scanlines, and a pulsing grid background
- **Adaptive AI Obstacles** — Barriers use BFS-based pathfinding to anticipate your next move and shift to block you
- **Guaranteed Fair Play** — The AI never fully blocks all paths; it always leaves at least one route open
- **Hint System** — BFS shortest-path solver highlights your optimal next step on demand
- **Level Progression** — Each level increases obstacle count and AI aggression
- **Animated Grid** — Smooth CSS transitions on cell changes, pulsing glows, and shift animations
- **AI Agent Log** — Real-time log of AI behavior messages and game events
- **Full Keyboard Support** — Arrow keys and WASD for movement
- **D-Pad Controls** — On-screen directional buttons for touch/mouse users
- **Score Tracking** — Score penalized by moves and obstacle shifts to reward efficiency

---

## AI Concepts Used

| Concept | Implementation |
|---|---|
| **Breadth-First Search (BFS)** | Used for shortest-path finding from player → goal, and for obstacle shift planning |
| **Greedy Heuristic** | Obstacles sort by Manhattan distance to intercept the player's next BFS step |
| **Adversarial Planning** | AI simulates post-shift board state to ensure it doesn't fully block the player (min-viable safety check) |
| **Adaptive Difficulty** | Number of obstacles and shifts per move scale with the current level |
| **State Space Search** | Full grid state maintained and re-evaluated every turn |

---

## Project Structure

```
mindgrid/
├── index.html   — Game layout and DOM structure
├── style.css    — Cyber neon theme, animations, responsive layout
├── script.js    — Game engine, AI logic, BFS pathfinding, event handling
└── README.md    — This file
```

---

## How to Run Locally

No build tools, no dependencies, no server required.

**Option 1 — Direct open**
1. Download or clone this repository
2. Open `index.html` in any modern browser (Chrome, Firefox, Edge, Safari)

**Option 2 — VS Code Live Server**
1. Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension
2. Right-click `index.html` → **Open with Live Server**

**Option 3 — Python local server**
```bash
cd mindgrid
python3 -m http.server 8080
# Visit http://localhost:8080
```

---

## How to Play

| Action | Control |
|---|---|
| Move Up | `↑` Arrow or `W` or D-Pad ↑ |
| Move Down | `↓` Arrow or `S` or D-Pad ↓ |
| Move Left | `←` Arrow or `A` or D-Pad ← |
| Move Right | `→` Arrow or `D` or D-Pad → |
| Get Hint | Click **HINT** button |
| New Game | Click **NEW GAME** button |

**Win:** Reach the yellow `◆` TARGET node.  
**Lose:** All paths to the target are blocked by AI barriers.

---

## Scoring

```
Score = (Level × 1000) − (Moves × 30) − (Shifts × 15)
```

Minimize your moves and reduce the number of obstacle shifts to maximize score.

---

## License

MIT — free to use, fork, and build upon.
