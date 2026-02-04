# Comer Sano - RAG Nutricional

Aplicación Next.js que permite consultar evidencia científica nutricional usando RAG (Retrieval Augmented Generation) con papers académicos como fuente.

## Arquitectura

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Next.js App   │────▶│    Supabase     │     │   OpenAI API    │
│   (Vercel)      │     │   (pgvector)    │     │   (Embeddings)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

## Setup

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

Copia `.env.local.example` a `.env.local` y completa las variables:

```bash
cp .env.local.example .env.local
```

Variables requeridas:
- `NEXT_PUBLIC_SUPABASE_URL` - URL de tu proyecto Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Clave anónima de Supabase
- `SUPABASE_SERVICE_ROLE_KEY` - Clave de servicio de Supabase
- `OPENAI_API_KEY` - API key de OpenAI

### 3. Configurar base de datos

Ejecuta el SQL en `supabase/migrations/001_initial_schema.sql` en el SQL Editor de Supabase Dashboard.

### 4. Ingestar papers

Asegúrate de tener PDFs en la carpeta `papers/`:

```bash
npm run ingest
```

### 5. Iniciar desarrollo

```bash
npm run dev
```

## Scripts

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Construye la aplicación para producción |
| `npm run ingest` | Procesa PDFs y los ingesta a Supabase |
| `npm run test:rag` | Ejecuta tests del sistema RAG |

## Estructura

```
comer_sano/
├── app/                    # Next.js App Router
│   ├── api/rag/           # Endpoint RAG
│   ├── layout.tsx         # Layout principal
│   └── page.tsx           # Página principal
├── components/            # Componentes React
├── lib/                   # Lógica de negocio
│   ├── supabase/         # Clientes Supabase
│   ├── embeddings/       # Generación embeddings
│   └── rag/              # Búsqueda y prompts
├── scripts/              # Scripts de CLI
├── papers/               # PDFs a procesar
└── supabase/            # Migraciones SQL
```

## Uso

1. Escribe tu consulta sobre nutrición
2. Opcionalmente, selecciona restricciones de evidencia
3. La aplicación buscará evidencia relevante en los papers
4. Recibirás una respuesta basada únicamente en la evidencia científica

## Tecnologías

- **Next.js 14** - Framework React con App Router
- **Supabase** - Base de datos PostgreSQL con pgvector
- **OpenAI** - Embeddings (text-embedding-3-small) y chat (gpt-4o-mini)
- **Tailwind CSS** - Estilos
- **TypeScript** - Tipado estático

## Notas

- Las respuestas se basan exclusivamente en la evidencia de los papers
- Si no hay información suficiente, el sistema lo indicará explícitamente
- No proporciona consejos médicos
