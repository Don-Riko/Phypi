# Motor matemático de Phy-P1

El motor matemático es el componente que convierte lo que escribe el jugador (`y = -0.5*x^2 + 5`) en una trayectoria, decide si esa trayectoria cumple el objetivo del desafío y devuelve una retroalimentación educativa. No depende de Phaser, de Godot ni de ningún sistema de renderizado: recibe texto y un contexto, y devuelve datos.

Existe en dos implementaciones equivalentes que comparten diseño, gramática, reglas de puntuación y suite de pruebas:

| Implementación | Ruta | Pruebas |
|---|---|---|
| TypeScript (web, Phaser 3) | [`src/math-engine/`](../src/math-engine) | [`tests/math-engine.test.ts`](../tests/math-engine.test.ts), [`tests/notation.test.ts`](../tests/notation.test.ts) |
| GDScript (escritorio, Godot 4) | [`godot/scripts/math_engine/`](../godot/scripts/math_engine) | [`godot/tests/test_math_engine.gd`](../godot/tests/test_math_engine.gd), [`godot/tests/test_notation.gd`](../godot/tests/test_notation.gd) |

---

## 1. Cómo se diseñó

### Principios

1. **Seguridad.** El motor nunca ejecuta código. No usa `eval()`, `Function()` ni `Expression` de Godot con entrada del usuario. El texto se tokeniza, se convierte en un árbol de sintaxis (AST) y se evalúa recorriendo ese árbol. Solo existen las operaciones y funciones que el motor define.
2. **Evaluación por intención.** No se compara la expresión del jugador con una respuesta predefinida. Se genera la curva que describe y se mide si pasa cerca del objetivo. `y = x + 2`, `y = 1*x + 2` y `y = 2 + x` son igual de válidas.
3. **Independencia del motor gráfico.** La entrada es texto y un diccionario de contexto; la salida es un diccionario de resultado. El juego decide cómo dibujarlo.
4. **Retroalimentación que enseña.** Los mensajes orientan sobre la forma de la solución sin revelar valores.
5. **Tolerancia a la notación.** Acepta `**`, `×`, `÷`, superíndices (`x²`), `√`, multiplicación implícita (`3x`, `2(x+1)`, `xx`) y espacios arbitrarios.

### Arquitectura en etapas

El procesamiento es un pipeline lineal de seis etapas. Cada etapa es una clase pequeña con una sola responsabilidad.

| Etapa | Clase | Entrada | Salida |
|---|---|---|---|
| 1. Normalización | `Notation` | Texto crudo | Texto canónico |
| 2. Análisis léxico | `Lexer` | Texto canónico | Lista de tokens |
| 3. Análisis sintáctico | `Parser` | Tokens | AST |
| 4. Evaluación | `Evaluator` | AST + rango de x | Trayectoria `[{x, y}]` |
| 5. Verificación del objetivo | `MathEngine._check_goal` | Trayectoria + objetivos | `goalReached`, `accuracy`, `nearestDistance` |
| 6. Puntuación y feedback | `FeedbackGenerator` | Métricas + intentos + complejidad | `score`, `feedback` |

`MathEngine` orquesta las seis etapas y es la única clase que un juego necesita usar.

### Gramática

El parser es descendente recursivo. La precedencia va de menor a mayor:

```text
expression     = assignment | additive
assignment     = VARIABLE '=' additive
additive       = multiplicative (('+' | '-') multiplicative)*
multiplicative = power (('*' | '/') power)*
power          = unary ('^' power)?            ; asociativo a la derecha: x^2^3 = x^(2^3)
unary          = ('+' | '-') unary | primary
primary        = NUMBER | VARIABLE | function_call | '(' expression ')'
function_call  = FUNCTION '(' expression (',' expression)* ')'
```

Funciones permitidas: `sin`, `cos`, `tan`, `sqrt`, `abs`, `log`. Cualquier otro identificador se trata como variable; si no está definida al evaluar, es un error.

### Nodos del AST

| Nodo | Campos | Ejemplo de origen |
|---|---|---|
| `Number` | `value` | `3.14` |
| `Variable` | `name` | `x` |
| `BinaryOp` | `operator`, `left`, `right` | `2 * x` |
| `UnaryOp` | `operator`, `operand` | `-x` |
| `FunctionCall` | `name`, `args` | `sqrt(x)` |
| `Assignment` | `variable`, `expression` | `y = ...` (solo se evalúa el lado derecho) |

### Reglas de evaluación del objetivo

- La trayectoria se muestrea desde `xRange.min` hasta `xRange.max` con paso `xRange.step`. Los puntos no finitos (división entre cero, raíz de negativo) se descartan en silencio.
- Se calcula la distancia euclidiana mínima entre cualquier punto de la trayectoria y cualquier objetivo.
- El objetivo se considera alcanzado si esa distancia es `≤ 30` unidades matemáticas (umbral `threshold`).
- `accuracy` = `max(80, 100 - distancia)` si se alcanzó; si no, `max(0, 100 - distancia * 0.5)`.
- Si el desafío no define objetivos, se considera alcanzado con precisión 100 (modo sandbox).

### Reglas de puntuación

| Dimensión | Cálculo |
|---|---|
| `accuracy` | Descrita arriba, 0–100 |
| `efficiency` | `100 - (intentos - 1) * 15`, mínimo 0 |
| `creativity` | Según nodos del AST: ≤3 → 90, ≤5 → 70, ≤8 → 50, más → 30 |
| `overall` | `accuracy*0.40 + efficiency*0.25 + creativity*0.20 + 15 si se alcanzó`, tope 100 |

La complejidad premia soluciones simples: una expresión elegante es creativa.

### Tipos de feedback

| Condición | `type` | Intención |
|---|---|---|
| Objetivo alcanzado | `success` | Confirmar y celebrar |
| `accuracy ≥ 70` | `partial` | Indicar que falta ajustar parámetros |
| `accuracy ≥ 30` | `hint` | Sugerir cambiar la forma de la función |
| Menos | `error` | Replantear el enfoque |
| Error de sintaxis | `error` | Mensaje `Syntax error: ...` con posición |

---

## 2. Diagrama de flujo

```mermaid
flowchart TD
    A([Jugador escribe expresión]) --> B[/Texto + ChallengeContext/]
    B --> C[Notation.normalize<br/>** → ^, × → *, x² → x^2,<br/>√ → sqrt, 3x → 3*x]
    C --> D[Lexer.tokenize]
    D --> D1{¿Carácter<br/>inválido?}
    D1 -- sí --> E1[/valid=false<br/>feedback: Syntax error/]
    D1 -- no --> F[Parser.parse → AST]
    F --> F1{¿Sintaxis<br/>correcta?}
    F1 -- no --> E1
    F1 -- sí --> G{¿Es<br/>Assignment?}
    G -- sí --> G1[Usar lado derecho]
    G -- no --> G2[Usar AST completo]
    G1 --> H
    G2 --> H[Evaluator.generate_trajectory<br/>para x en xRange]
    H --> H1{¿Hay puntos<br/>finitos?}
    H1 -- no --> E2[/valid=true, trajectory=[]<br/>feedback: sin puntos válidos/]
    H1 -- sí --> I[_check_goal<br/>distancia mínima a objetivos]
    I --> J{distancia ≤ 30}
    J -- sí --> K1[goalReached=true<br/>accuracy ≥ 80]
    J -- no --> K2[goalReached=false<br/>accuracy = 100 - d*0.5]
    K1 --> L
    K2 --> L[_calculate_complexity<br/>nodos del AST]
    L --> M[Feedback.calculate_score<br/>accuracy, efficiency,<br/>creativity, overall]
    M --> N[Feedback.generate<br/>success / partial / hint / error]
    N --> O[/EvaluationResult/]
    O --> P{goalReached}
    P -- sí --> Q([Juego: SOLUTION_VALID<br/>dibuja trayectoria, invoca dron])
    P -- no --> R([Juego: SOLUTION_FAILED<br/>muestra feedback, permite reintento])
    E1 --> R
    E2 --> R
```

Las etapas de la columna central son el motor. Los nodos redondeados de los extremos son el juego: el motor no sabe quién escribe ni quién escucha.

---

## 3. Cómo usarlo

### Contrato de entrada: `ChallengeContext`

```jsonc
{
  "id": "hill_linear_01",                 // identificador; agrupa el contador de intentos
  "concept": "linear_functions",          // informativo, se muestra en la UI
  "allowedOperations": ["+", "-", "*", "x"], // informativo; el parser acepta toda la gramática
  "objective": "Build a straight path to cross the gap",
  "targetPoints": [{ "x": 10, "y": 3 }],  // opcional; sin objetivos, todo cuenta como éxito
  "xRange": { "min": 0, "max": 14, "step": 0.5 } // opcional; por defecto 0..10 paso 0.5
}
```

`allowedOperations` no restringe el parser. Si un juego quiere limitar operadores, debe validarlo antes de llamar al motor o inspeccionar el AST devuelto.

### Contrato de salida: `EvaluationResult`

```jsonc
{
  "valid": true,                 // false solo si hubo error de sintaxis
  "expression": "y = 0.3*x",
  "ast": { "type": "Assignment", "variable": "y", "expression": { "...": "..." } },
  "trajectory": [{ "x": 0, "y": 0 }, { "x": 0.5, "y": 0.15 }, "..."],
  "goalReached": true,
  "score": { "accuracy": 100, "efficiency": 100, "creativity": 90, "overall": 100 },
  "feedback": {
    "type": "success",
    "message": "Excellent trajectory! The robot reaches the target.",
    "details": "Path length: 29 units"
  },
  "error": "..."                 // solo presente cuando valid=false
}
```

### Uso en TypeScript

```ts
import { MathEngine, ChallengeContext } from './src/math-engine';

const engine = new MathEngine();

const challenge: ChallengeContext = {
  id: 'demo_01',
  concept: 'functions',
  allowedOperations: ['+', '-', '*', '^'],
  objective: 'Reach (5, 7)',
  targetPoints: [{ x: 5, y: 7 }],
  xRange: { min: 0, max: 10, step: 0.5 },
};

const result = engine.evaluate('y = x + 2', challenge);
if (result.goalReached) {
  drawPath(result.trajectory!);
}
console.log(result.feedback.message, result.score.overall);

// Utilidades
engine.evaluateAt('x^2', 3);          // 9
engine.getAttemptCount('demo_01');    // 1
engine.resetAttempts('demo_01');
```

### Uso en GDScript

```gdscript
const MathEngine = preload("res://scripts/math_engine/math_engine.gd")
var engine := MathEngine.new()

var challenge := {
	"id": "demo_01",
	"concept": "functions",
	"allowedOperations": ["+", "-", "*", "^"],
	"objective": "Reach (5, 7)",
	"targetPoints": [{"x": 5, "y": 7}],
	"xRange": {"min": 0, "max": 10, "step": 0.5},
}

var result := engine.evaluate("y = x + 2", challenge)
if result.goalReached:
	draw_path(result.trajectory)
print(result.feedback.message, " ", result.score.overall)

# Utilidades
engine.evaluate_at("x^2", 3.0)      # 9.0 (NAN si la expresión es inválida)
engine.get_attempt_count("demo_01") # 1
engine.reset_attempts("demo_01")
```

### Vista previa en vivo sin contar intentos

La terminal del juego evalúa cada tecla para dibujar la curva mientras el jugador escribe. Para no inflar el contador de intentos, usa un `id` desechable y lo reinicia:

```gdscript
var preview_context := challenge.duplicate(true)
preview_context["id"] = "__preview__"
var preview := engine.evaluate(text, preview_context)
engine.reset_attempts("__preview__")
```

### Pistas de tutorial

`TutorialHints` (TS: `src/data/tutorial-hints.ts`; GD: `godot/scripts/math_engine/tutorial_hints.gd`) asocia un `challengeId` con patrones de fórmula (`y = a*x + b`) y un consejo. Es opcional y vive junto al motor porque comparte el vocabulario de los desafíos, pero no participa en la evaluación.

---

## 4. Cómo integrarlo en este u otros juegos

### Qué necesita el juego

1. **Una fuente de texto**: un campo de entrada, un teclado en pantalla, un bloque arrastrable que genere texto.
2. **Un `ChallengeContext` por desafío**: lo ideal es definirlo en datos de nivel, como hace Phy-P1 en `data.terminal.*`.
3. **Un lugar donde reaccionar** al `EvaluationResult`: dibujar la trayectoria, mover algo por ella, abrir una puerta, dar puntos.

### Patrón de integración usado en Phy-P1

```text
Datos de nivel ──► Terminal (UI) ──► MathEngine.evaluate ──► EventBus
                        ▲                                        │
                        │                              SOLUTION_VALID / SOLUTION_FAILED
                        │                                        ▼
                  jugador escribe                       Escena: dron, trayectoria, emociones
```

- La terminal es el único cliente directo del motor. Convierte el `data` del objeto interactivo en `ChallengeContext` y llama a `evaluate`.
- El resultado se publica en el bus de eventos. La escena no conoce el motor; solo escucha eventos.
- La escena transforma la trayectoria matemática a coordenadas de mundo con un origen y una escala (`15 px` por unidad en Phy-P1) e invierte el eje Y, porque en pantalla Y crece hacia abajo:

```gdscript
var world_point := Vector2(origin.x + p.x * scale, origin.y - p.y * scale)
```

### Pasos para otro juego

1. **Copiar la carpeta del motor** (`src/math-engine/` o `godot/scripts/math_engine/`). No tiene dependencias externas; en Godot usa `RegEx`, que es parte del motor.
2. **Copiar las pruebas** y ejecutarlas antes de tocar nada:
   - Web: `npm test`
   - Godot: `godot --headless --path godot -s tests/run_tests.gd`
3. **Definir desafíos** como `ChallengeContext`. Ajustar `xRange` al tamaño del escenario y `targetPoints` a lo que el jugador debe alcanzar.
4. **Conectar la entrada** y llamar a `evaluate`.
5. **Mapear la trayectoria** al mundo con origen, escala e inversión de Y.
6. **Decidir qué hacer con el resultado**. Usar `score.overall` para estrellas, `feedback.type` para color y tono del mensaje.

### Puntos de extensión

| Qué cambiar | Dónde |
|---|---|
| Añadir una función matemática (`exp`, `floor`) | `Lexer.ALLOWED_FUNCTIONS`, `Evaluator.MATH_FUNCTIONS` (TS) / `_evaluate_function` (GD), `Notation.KNOWN_FUNCTIONS` |
| Añadir una notación alternativa (`^` como `pow`, letras griegas) | `Notation.NOTATION_RULES` (TS) / `normalize` (GD) |
| Cambiar el umbral de éxito | Parámetro `threshold` de `_check_goal` (30 por defecto) |
| Cambiar pesos de la puntuación | `FeedbackGenerator.calculateScore` / `calculate_score` |
| Traducir o reescribir mensajes | `FeedbackGenerator.generate*` |
| Evaluar en varias variables (`z = f(x, y)`) | `Evaluator.evaluate` ya acepta un diccionario de variables; `generate_trajectory` tendría que muestrear en dos ejes |
| Restringir operadores por desafío | Validar `allowedOperations` contra el AST antes de evaluar |

### Diferencias entre implementaciones

| Aspecto | TypeScript | GDScript |
|---|---|---|
| Errores de lexer y parser | Lanzan `Error` | No lanzan: `Lexer.last_error`, `Parser.error`; `MathEngine.evaluate` los convierte en resultado `valid=false` |
| Errores de evaluación | Lanzan `Error` | Devuelven `NAN` y dejan el mensaje en `Evaluator.last_error` |
| AST | Tipos de TypeScript | Diccionarios con la clave `type` |
| Detección de funciones | `Set` | `Array.has` |

El resto (gramática, puntuación, umbrales, mensajes) coincide y está cubierto por las mismas pruebas.

---

## 5. Referencia de código

### TypeScript (`src/math-engine/`)

| Archivo | Clase / función | Responsabilidad |
|---|---|---|
| [`types.ts`](../src/math-engine/types.ts) | `TokenType`, `NodeType`, `ASTNode`, `ChallengeContext`, `EvaluationResult`, `EvaluationScore`, `FeedbackMessage` | Contratos de datos |
| [`notation.ts`](../src/math-engine/notation.ts) | `normalizeNotation`, `insertImplicitMultiplication`, `NOTATION_RULES` | Etapa 1: notación alternativa a canónica |
| [`lexer.ts`](../src/math-engine/lexer.ts) | `Lexer.tokenize` | Etapa 2: tokens |
| [`parser.ts`](../src/math-engine/parser.ts) | `Parser.parse` | Etapa 3: AST |
| [`evaluator.ts`](../src/math-engine/evaluator.ts) | `Evaluator.evaluate`, `Evaluator.generateTrajectory` | Etapa 4: números y trayectoria |
| [`feedback.ts`](../src/math-engine/feedback.ts) | `FeedbackGenerator.generate`, `FeedbackGenerator.calculateScore` | Etapa 6: puntuación y mensajes |
| [`MathEngine.ts`](../src/math-engine/MathEngine.ts) | `MathEngine.evaluate`, `evaluateAt`, `parse`, `resetAttempts`, `getAttemptCount` | Orquestación y etapa 5 (`checkGoal`, `calculateComplexity`) |
| [`index.ts`](../src/math-engine/index.ts) | reexportaciones | Punto de entrada público |
| [`../data/tutorial-hints.ts`](../src/data/tutorial-hints.ts) | `TUTORIAL_HINTS`, `formatTutorialHint` | Pistas opcionales |

Cliente en el juego: [`src/ui/TerminalUI.ts`](../src/ui/TerminalUI.ts) (`submitExpression`, `updateLivePreview`). Consumidores del resultado: [`src/scenes/MagicHillScene.ts`](../src/scenes/MagicHillScene.ts) (`onSolutionValid`), [`src/ui/TrajectoryRenderer.ts`](../src/ui/TrajectoryRenderer.ts).

### GDScript (`godot/scripts/math_engine/`)

| Archivo | Clase | Métodos públicos |
|---|---|---|
| [`notation.gd`](../godot/scripts/math_engine/notation.gd) | `MathNotation` | `normalize(input) -> {normalized, applied}`, `insert_implicit_multiplication(input)` |
| [`lexer.gd`](../godot/scripts/math_engine/lexer.gd) | `MathLexer` | `tokenize() -> Array`, `last_error`, enum `TokenType` |
| [`parser.gd`](../godot/scripts/math_engine/parser.gd) | `MathParser` | `parse(input) -> Dictionary`, `error` |
| [`evaluator.gd`](../godot/scripts/math_engine/evaluator.gd) | `MathEvaluator` | `evaluate(node, variables) -> float`, `generate_trajectory(node, x_range) -> Array`, `last_error` |
| [`feedback.gd`](../godot/scripts/math_engine/feedback.gd) | `MathFeedback` | `generate(context) -> Dictionary`, `calculate_score(context) -> Dictionary` |
| [`math_engine.gd`](../godot/scripts/math_engine/math_engine.gd) | `MathEngine` | `evaluate(expression, context)`, `evaluate_at(expression, x)`, `parse(expression)`, `reset_attempts(id)`, `get_attempt_count(id)` |
| [`tutorial_hints.gd`](../godot/scripts/math_engine/tutorial_hints.gd) | `TutorialHints` | `format_hint(id) -> String`, `get_hint(id) -> Dictionary` |

Cliente en el juego: [`godot/scripts/ui/terminal_ui.gd`](../godot/scripts/ui/terminal_ui.gd) (`_submit_expression`, `_update_live_preview`). Consumidores del resultado: [`godot/scripts/scenes/magic_hill.gd`](../godot/scripts/scenes/magic_hill.gd) (`_on_solution_valid`), [`godot/scripts/ui/world_trajectory.gd`](../godot/scripts/ui/world_trajectory.gd), [`godot/scripts/scenes/permanent_trajectory.gd`](../godot/scripts/scenes/permanent_trajectory.gd).

### Pruebas

| Suite | Cubre |
|---|---|
| `tests/math-engine.test.ts` / `godot/tests/test_math_engine.gd` | Tokens, precedencia, asociatividad de `^`, asignación, funciones, errores de sintaxis, división entre cero, variable indefinida, trayectoria, objetivo alcanzado, contador de intentos, `evaluateAt`, feedback |
| `tests/notation.test.ts` / `godot/tests/test_notation.gd` | `**`, `×`, `÷`, superíndices, multiplicación implícita, preservación de nombres de función, reglas aplicadas, integración notación + motor |

Ejecución:

```bash
# Web
npm test

# Godot (incluye también las pruebas de assets)
godot --headless --path godot -s tests/run_tests.gd
```

---

## 6. Ejemplo completo: del texto al mundo

Desafío 1 de The Wizard Hill. Objetivo en `(10, 3)`, `x` de 0 a 14 con paso 0.5. El jugador escribe `y = 0.3x`.

1. `Notation`: `0.3x` → `0.3*x`.
2. `Lexer`: `[VARIABLE y] [EQUALS] [NUMBER 0.3] [MULTIPLY] [VARIABLE x] [EOF]`.
3. `Parser`: `Assignment(y, BinaryOp(*, Number 0.3, Variable x))`.
4. `Evaluator`: 29 puntos, de `(0, 0)` a `(14, 4.2)`. En `x = 10`, `y = 3`.
5. `_check_goal`: distancia mínima 0 → `goalReached = true`, `accuracy = 100`.
6. Complejidad 4 nodos → `creativity = 70`. Primer intento → `efficiency = 100`. `overall = 40 + 25 + 14 + 15 = 94`.
7. Feedback `success`: "Excellent trajectory! The robot reaches the target."
8. El juego recibe `SOLUTION_VALID`, convierte cada punto a mundo (`origen + (x*15, -y*15)`), dibuja la curva y llama al dron.