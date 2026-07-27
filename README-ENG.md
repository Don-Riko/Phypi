# 🤖 Phy-P1: Dream Protocol

> Mathematics is not a classroom activity. It's a gameplay mechanic.

**Phy-P1** is a 2D educational platform game where mathematical concepts become interactive gameplay tools. The player controls Phy-P1, a small cube-shaped robot trapped in a dream world where the only way to progress is to understand and apply the mathematical rules that govern the environment.

[🌐 Versión en Español](./README.md)

---

## 🎯 Purpose

Phy-P1 is an **open platform for unconventional learning**: learning through real, hands-on experiences — not quizzes or repetitive exercises.

The game demonstrates that it's possible to teach mathematical concepts organically, where the student discovers knowledge through interaction with a world that needs it to function.

---

## 📚 Context

This project was developed as a practical application of knowledge acquired during the **Código Facilito Bootcamp**, integrating modern web development, software architecture, cloud deployment, and product design.

---

## 🎮 How It Works

The core gameplay loop:

```
Explore → Find challenge → Open math terminal →
Propose solution → World reacts → Receive feedback → Progress
```

The player doesn't solve equations in a form. The player **teaches the robot how the world works** through mathematical expressions that modify the environment in real time.

---

## 🧠 Math Engine

Phy-P1 includes a math engine built from scratch:

- **Secure parser** — No `eval()`, no arbitrary code execution
- **Abstract Syntax Tree (AST)** — Custom lexical and syntactic analysis
- **Intent-based evaluation** — Doesn't check if the answer matches a predefined one, but whether the solution achieves the goal within the game world
- **Educational feedback** — Contextual guidance that teaches without giving the answer

### Supported Operations

```
+  -  *  /  ^  ()  =  x  y
```

---

## 🏆 Evaluation System

Each challenge evaluates the player's solution across multiple dimensions:

| Dimension | Question |
|-----------|----------|
| **Accuracy** | Does the solution achieve the objective? |
| **Efficiency** | How many resources were consumed? |
| **Creativity** | Was an elegant or unexpected solution found? |
| **Progress** | Does it demonstrate concept understanding? |

Results are reflected in a **star rating** and **token reward** system.

---

## 🌍 Scenarios

### 1. The Wizard Hill (Magic Hill)
**Theme:** Functions and graphs  
The player creates mathematical trajectories to reach impossible platforms.

### 2. Wizard Pursuit
**Theme:** Scales and proportions  
The robot modifies its size to escape, exploring scale relationships.

### 3. The Factory
**Theme:** Applied physics and resource management  
Optimization, speed, time, and energy in an industrial environment.

---

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Language | TypeScript (strict mode) |
| Game Engine | Phaser 3 |
| Bundler | Vite |
| Testing | Vitest |
| Deployment | AWS Free Tier (S3 + CloudFront) |
| Persistence | LocalStorage (browser) |

---

## 🏗️ Architecture

The project follows a modular architecture with independent systems:

```
src/
├── scenes/        → Game scenes (Boot, Preload, MagicHill...)
├── entities/      → Entities (Player, Drone, WorldObjects)
├── systems/       → Modular systems (EventBus, SaveManager, AudioManager, SceneManager)
├── ui/            → Interface (TerminalUI, DialogueBox, PauseMenu)
├── math-engine/   → Independent math engine (parser, evaluator, feedback)
├── data/          → Level configuration and data
└── main.ts        → Entry point
```

### Key Principles

- **Separation of concerns** — Game logic, UI, and education are independent
- **Data-driven** — Levels are defined by configuration, not hardcoded logic
- **Event-driven communication** — Systems communicate through a centralized EventBus
- **Isolated math engine** — Does not depend on Phaser or any rendering system

---

## 🚀 Quick Start

### Requirements

- Node.js
- npm

### Installation

```bash
git clone <repo-url>
cd phy-p1
npm install
```

### Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

### Tests

```bash
npm test
```

---

## 🎨 Visual Identity

- **Style:** Retro-futuristic pixel art
- **Animations:** Intentional 10 FPS
- **Character:** Cube-shaped robot with expressive screen
- **Emotional states:** Communicated through screen colors (white, yellow, orange, red, green, blue)

---

## 📖 Narrative

A child falls asleep over a comic book featuring a mysterious robot called Phy-P1. During sleep, imagination, worries, and unfinished learning merge together. The comic world comes alive, and Phy-P1 awakens inside this dream world with a mission he doesn't fully understand.

> Knowledge transforms impossible problems into solvable challenges.

---

## ☁️ Deployment

The game is deployed as a static web application using AWS Free Tier:

```
Local build → S3 Bucket → CloudFront → Public URL (HTTPS)
```

No backend required for the demo. No recurring costs.

---

## 📄 License

MIT

---

## 🙌 Credits

Project developed as part of the **Código Facilito Bootcamp** — applying web development, software architecture, and cloud services into a functional product with educational purpose.

---

> *Phy-P1 doesn't learn because someone teaches him. He learns because the world forces him to understand.*
