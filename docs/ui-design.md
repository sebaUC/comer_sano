# UI / UX Design — Comer Sano
Version: v1.0  
Style codename: Green Glow Dark  
Last update: 2026-02-02

---

## 1. Objetivo del producto

Comer Sano es una aplicación de consulta nutricional basada en evidencia científica.
El objetivo del frontend es:

- Transmitir **confianza académica**
- Mantener una **sensación calmada y profesional**
- Acompañar al usuario (no prescribir ni alarmar)
- Priorizar claridad, jerarquía y foco

No es una app de marketing, ni lifestyle, ni wellness emocional.
Es una **herramienta seria**, moderna y premium.

---

## 2. Usuario y contexto emocional

### Usuario principal
- Adulto joven / adulto
- Interesado en salud, nutrición o bienestar
- No necesariamente experto
- Puede venir con dudas, molestias o inseguridad

### Estado emocional esperado
- Curiosidad
- Leve preocupación
- Búsqueda de claridad

### Implicancias de UX
- Evitar saturación visual
- Evitar colores alarmistas
- Evitar lenguaje imperativo
- UI que “acompaña”, no que “ordena”

---

## 3. Estilo visual (NO NEGOCIABLE)

### Personalidad visual
- Dark UI premium
- Tecnológica pero humana
- Sobria, silenciosa, contenida
- Inspiración: dashboards Web3, herramientas AI, productos profesionales

### Sensación buscada
> “Estoy usando una herramienta seria, moderna y bien construida.”

### Sensación a evitar
- SaaS genérico
- Dribbble flashy
- Marketing landing page
- App de hábitos o gamificación

---

## 4. Design Tokens (sistema mínimo)

### 🎨 Colores

**Base**
- Background: `#0B0F0E`
- Surface (cards): `#101615`
- Surface subtle: `#0E1312`
- Border: `rgba(255,255,255,0.08)`

**Texto**
- Primary: `rgba(255,255,255,0.92)`
- Secondary: `rgba(255,255,255,0.72)`
- Muted: `rgba(255,255,255,0.52)`

**Accentos**
- Green primary: `#7CFF6B`
- Green secondary: `#30D158`

**Estados**
- Success: `#2ECC71`
- Warning: `#FFB020`
- Error: `#FF5C5C`

👉 El verde es **identidad**, no decoración.
Solo se usa en:
- CTA principal
- Estados activos
- Indicadores clave
- Glow sutil

---

### 📐 Radius

- Cards: `16px`
- Inputs: `12px`
- Buttons: `12px`
- Badges / pills: `999px`

---

### 🌫️ Sombras y glow

- Sombras **muy sutiles**
- Nada de sombras duras o elevaciones exageradas
- Glow verde:
  - Solo en hover/focus
  - Muy suave
  - Nunca constante

Ejemplo conceptual:
- `shadow: 0 0 0 1px rgba(255,255,255,0.04)`
- `glow (hover): 0 0 24px rgba(124,255,107,0.12)`

---

### 📏 Espaciado

Sistema base 4px:

- xs: 8
- sm: 12
- md: 16
- lg: 24
- xl: 32
- xxl: 48

Siempre priorizar **aire** sobre densidad.

---

## 5. Tipografía

- Font principal: **Inter**
- Sans-serif limpia
- Sin serif, sin display fonts

### Jerarquía sugerida
- H1: 28–32px
- H2: 20–22px
- H3: 16–18px
- Body: 14–15px
- Helper / meta: 12–13px

Peso:
- Titles: 500–600
- Body: 400
- Muted: 400

---

## 6. Layout global

### App Shell

- Sidebar izquierda (persistente)
- Topbar superior (contextual)
- Contenido centrado con ancho máximo

### Contenido
- Max width: 1100–1200px
- Cards como unidad principal
- Secciones bien separadas

### Sidebar
- Íconos + labels
- Estado activo con verde
- Fondo ligeramente más oscuro que content

---

## 7. Navegación y modos

La app tiene **dos modos principales**:

### 1. Chat / Consulta
- Modo por defecto
- Entrada libre de texto
- Respuesta explicativa
- Evidencia asociada

### 2. Generación de menú
- Modo explícito
- Output estructurado
- Desayuno / Almuerzo / Cena
- Principios nutricionales visibles

La selección de modo debe ser:
- Clara
- Explícita
- No automática

---

## 8. Pantallas principales

### 🧠 Chat / Consulta

**Bloques**
1. QueryCard (input)
2. AnswerCard (respuesta)
3. Confidence indicator
4. EvidenceList (colapsable)

**Principios**
- El input manda
- La respuesta es protagonista
- La evidencia respalda (no compite)

---

### 🍽️ Generación de menú

**Bloques**
1. Header con contexto
2. MenuCard (desayuno / almuerzo / cena)
3. Sidebar o sección de principios
4. Disclaimer visible pero discreto

**Estilo**
- Más estructura
- Menos texto libre
- Cards claras y separadas

---

### ⚙️ Settings / Preferencias

- Tema (futuro)
- Preferencias de evidencia
- Información legal
- Disclaimers

Estilo:
- Simple
- Formularios claros
- Nada decorativo

---

### 🔐 Auth / Onboarding

- Layout dividido
- Panel izquierdo con glow verde
- Panel derecho con formulario
- Inputs oscuros, foco verde

Inspiración directa de tus referencias de signup.

---

## 9. Componentes clave

### Card
- Base del sistema
- Fondo surface
- Border sutil
- Padding generoso

### Primary Button
- Verde
- Texto oscuro
- Hover con glow suave
- Disabled claramente visible

### Input / Textarea
- Fondo surface subtle
- Border fino
- Focus ring verde sutil
- Placeholder muted

### Badge / Confidence
- Forma pill
- Color según nivel
- Texto explicativo cercano

### Evidence List
- Accordion / collapsible
- Meta-info visible
- No sobrecargar

---

## 10. Estados y feedback

Siempre contemplar:
- Hover
- Focus
- Loading
- Disabled
- Empty states

Los empty states deben ser:
- Calmados
- Informativos
- Nunca alarmistas

---

## 11. Accesibilidad (mínimo)

- Contraste suficiente
- Focus visible
- Click targets cómodos
- Texto legible en dark mode

---

## 12. Reglas para Claude (resumen operativo)

- Priorizar fidelidad visual sobre creatividad
- No inventar componentes
- Implementar bloque por bloque
- Seguir tokens y layout definidos aquí
- Ajustar solo con feedback explícito

Este documento es la **fuente de verdad**.
