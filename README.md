# 🤖 Phy-P1: Dream Protocol

> Las matemáticas no son un ejercicio de clase. Son una mecánica de juego.

**Phy-P1** es un videojuego educativo 2D de plataformas donde los conceptos matemáticos se convierten en herramientas interactivas de gameplay. El jugador controla a Phy-P1, un pequeño robot cúbico atrapado en un mundo onírico donde la única forma de avanzar es comprender y aplicar las reglas matemáticas que gobiernan el entorno.

[🌐 English Version](./README-ENG.md)

---

## 🎯 Propósito

Phy-P1 nace como una **plataforma abierta para el aprendizaje no convencional**: aprender mediante experiencias reales y didácticas, no mediante cuestionarios ni ejercicios repetitivos.

El juego demuestra que es posible enseñar conceptos matemáticos de forma orgánica, donde el estudiante descubre el conocimiento a través de la interacción con un mundo que lo necesita para funcionar.

---

## 📚 Contexto

Este proyecto fue desarrollado como aplicación práctica de los conocimientos adquiridos durante el **Bootcamp de Código Facilito**, integrando desarrollo web moderno, arquitectura de software, despliegue en la nube y diseño de producto.

---

## 🎮 ¿Cómo funciona?

El ciclo principal de juego:

```
Explorar → Encontrar desafío → Abrir terminal matemática →
Proponer solución → El mundo reacciona → Recibir feedback → Avanzar
```

El jugador no resuelve ecuaciones en un formulario. El jugador **enseña al robot cómo funciona el mundo** mediante expresiones matemáticas que modifican el entorno en tiempo real.

---

## 🧠 Motor Matemático

Phy-P1 incluye un motor matemático construido desde cero:

- **Parser seguro** — No usa `eval()` ni ejecuta código arbitrario
- **Árbol de Sintaxis Abstracta (AST)** — Análisis léxico y sintáctico propio
- **Evaluación por intención** — No verifica si la respuesta es idéntica a una predefinida, sino si la solución logra el objetivo dentro del mundo
- **Feedback educativo** — Retroalimentación contextual que guía sin dar la respuesta

### Operaciones soportadas

```
+  -  *  /  ^  ()  =  x  y
```

Diseño, uso, integración en otros juegos, diagrama de flujo y referencia de código: [`docs/MOTOR_MATEMATICO.md`](./docs/MOTOR_MATEMATICO.md).

---

## 🏆 Sistema de Evaluación

Cada desafío evalúa la solución del jugador en múltiples dimensiones:

| Dimensión | Pregunta |
|-----------|----------|
| **Precisión** | ¿La solución logra el objetivo? |
| **Eficiencia** | ¿Cuántos recursos consumió? |
| **Creatividad** | ¿Encontró una solución elegante o inesperada? |
| **Progreso** | ¿Demuestra comprensión del concepto? |

El resultado se refleja en un sistema de **estrellas** y **tokens** de recompensa.

---

## 🌍 Escenarios

### 1. The Wizard Hill (Magic Hill)
**Tema:** Funciones y gráficas  
El jugador crea trayectorias matemáticas para alcanzar plataformas imposibles.

### 2. Wizard Pursuit
**Tema:** Escalas y proporciones  
El robot modifica su tamaño para escapar, explorando relaciones de escala.

### 3. The Factory
**Tema:** Física aplicada y gestión de recursos  
Optimización, velocidad, tiempo y energía en un entorno industrial.

---

## 🛠️ Stack Tecnológico

| Componente | Tecnología |
|------------|-----------|
| Lenguaje | TypeScript (strict mode) |
| Motor de juego | Phaser 3 (web) / Godot 4 (escritorio) |
| Bundler | Vite |
| Testing | Vitest |
| Despliegue | GitHub Pages (temporal) / AWS Free Tier (próximamente) |
| Persistencia | LocalStorage (browser) |

---

## 🏗️ Arquitectura

El proyecto sigue una arquitectura modular con sistemas independientes:

```
src/
├── scenes/        → Escenas del juego (Boot, Preload, MagicHill...)
├── entities/      → Entidades (Player, Drone, WorldObjects)
├── systems/       → Sistemas modulares (EventBus, SaveManager, AudioManager, SceneManager)
├── ui/            → Interfaz (TerminalUI, DialogueBox, PauseMenu)
├── math-engine/   → Motor matemático independiente (parser, evaluator, feedback)
├── data/          → Configuración de niveles y datos
└── main.ts        → Punto de entrada
```

### Principios clave

- **Separación de responsabilidades** — Lógica de juego, UI y educación son independientes
- **Data-driven** — Los niveles se definen por configuración, no por código hardcodeado
- **Comunicación por eventos** — Los sistemas se comunican mediante un EventBus centralizado
- **Motor matemático aislado** — No depende de Phaser ni de ningún sistema de rendering

---

## 🚀 Inicio Rápido

### Requisitos

- Node.js
- npm

### Instalación

```bash
git clone <repo-url>
cd phy-p1
npm install
```

### Desarrollo

```bash
npm run dev
```

### Build de producción

```bash
npm run build
```

### Tests

```bash
npm test
```

---

## 🖥 Versión de escritorio (Godot)

El proyecto incluye una migración completa a **Godot 4** en la carpeta [`godot/`](./godot). La versión web sigue disponible y ambas comparten los sprites y la lógica educativa.

```bash
# Ejecutar la versión de escritorio
godot --path godot

# Pruebas del motor matemático (82 comprobaciones)
godot --headless --path godot -s tests/run_tests.gd
```

Hay presets de exportación para Linux, Windows y macOS. Consulta [`godot/README.md`](./godot/README.md) para ejecutar, exportar y probar, y [`godot/MIGRACION.md`](./godot/MIGRACION.md) para la equivalencia entre Phaser 3 y Godot 4.

La demo incluye a Phy-P1 con animaciones de salto, idle, reacciones y emociones, un dron aliado con ciclo completo de transporte, enemigos, jefe final, escenario con parallax por capas y normal maps generados con Sprite Fusion.

---

## 🎨 Identidad Visual

- **Estilo:** Pixel art retro-futurista
- **Animaciones:** 10 FPS intencional
- **Personaje:** Robot cúbico con pantalla expresiva
- **Estados emocionales:** Comunicados por colores en la pantalla del robot (blanco, amarillo, naranja, rojo, verde, azul)

---

## 📖 Narrativa

Un niño se queda dormido sobre un cómic que presenta a un misterioso robot llamado Phy-P1. Durante el sueño, la imaginación, las preocupaciones y el aprendizaje pendiente se fusionan. El mundo del cómic cobra vida, y Phy-P1 despierta dentro de este mundo onírico con una misión que no comprende del todo.

> El conocimiento transforma problemas imposibles en desafíos resolubles.

---

## ☁️ Despliegue

### Demo en vivo

> 🌐 **[Jugar Phy-P1 Demo](https://don-riko.github.io/Phypi/)**

Actualmente el proyecto se encuentra desplegado temporalmente en **GitHub Pages** mientras se resuelve la configuración técnica del entorno en AWS. Una vez completada la migración a AWS (S3 + CloudFront), este README se actualizará con el nuevo enlace de producción.

| Entorno | URL | Estado |
|---------|-----|:------:|
| GitHub Pages (temporal) | https://don-riko.github.io/Phypi/ | ✅ Activo |
| AWS Free Tier (definitivo) | *Pendiente* | 🔧 En configuración |

El juego es una aplicación web estática — corre completamente en tu navegador. Sin backend requerido, sin costos recurrentes.

---

## 🕹️ Modo Tutorial

Si el gameplay se vuelve complejo o es tu primera vez jugando, puedes activar el **Modo Tutorial** para recibir guías contextuales en cada desafío.

### ¿Cómo activarlo?

Al iniciar el juego, presiona la tecla **`T`** para activar el modo tutorial.

```
┌──────────────────────────────────────┐
│  Pantalla de inicio                  │
│                                      │
│  Presiona  [T]  → Modo Tutorial ON  │
│  Presiona  [ENTER]  → Juego normal  │
│                                      │
└──────────────────────────────────────┘
```

### ¿Qué ofrece el modo tutorial?

| Característica | Descripción |
|----------------|-------------|
| **Hints visuales** | Muestra pistas sobre el tipo de función necesaria (`y = a*x + b`, `y = -x^2 + b*x`, etc.) |
| **Guía sin respuestas** | Te orienta hacia la estructura de la solución, sin revelar los valores exactos |
| **Tips contextuales** | Explica conceptos como pendiente, arco, crecimiento según el desafío actual |
| **Progresivo** | Las pistas se adaptan: más detalle en los primeros desafíos, menos en los avanzados |

### Controles durante el juego

| Tecla | Acción |
|:-----:|--------|
| `←` `→` | Mover a Phy-P1 |
| `↑` / `Espacio` | Saltar |
| `E` | Interactuar con terminales |
| `T` | Activar/desactivar hints de tutorial |
| `ESC` | Menú de pausa |

> **Tip:** El modo tutorial no afecta la puntuación. Puedes activarlo y desactivarlo en cualquier momento sin perder progreso.

---

## 📄 Licencia

MIT

---

## 🙌 Créditos

Proyecto desarrollado como parte del **Bootcamp de Código Facilito** — aplicando desarrollo web, arquitectura de software y servicios cloud en un producto funcional con propósito educativo.

---

> *Phy-P1 no aprende porque alguien le enseña. Aprende porque el mundo lo obliga a comprender.*
