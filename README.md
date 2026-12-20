# Plataforma RENOVA — Fundación Reciclando Sonrisas

**De la capacitación al financiamiento verificable.**

Plataforma web diseñada para **Fundación Reciclando Sonrisas** (Atlántico, Colombia) que acompaña a organizaciones comunitarias y micro-fundaciones ambientales desde su fortalecimiento formativo hasta la postulación, financiamiento protegido en escrow sobre **Stellar Testnet (Trustless Work)** y rendición de cuentas transparente por hitos.

---

## Arquitectura en 3 Fases

La aplicación está organizada en tres experiencias complementarias bajo una identidad visual inspirada en [reciclandosonrisas.com](https://reciclandosonrisas.com/):

### 1. Vista Pública (`/`)
Puerta de entrada abierta para donantes, aliados y ciudadanía:
- **Hero institucional y métricas de impacto:** trayectoria de la fundación, voluntarios, residuos aprovechados (cultura 3R), árboles y cuidado del agua.
- **El recorrido en 5 pasos:** explica de forma interactiva la ruta completa (1. Fortalecimiento → 2. Sello RENOVA → 3. Campaña por hitos → 4. Donación protegida en escrow → 5. Transparencia pública).
- **Campaña activa:** muestra el avance de recaudación, los hitos de liberación en escrow y un simulador de aporte protegido en COP/USDC.
- **Portal de transparencia:** tabla auditable de ingresos al escrow, evidencias en revisión y liberaciones aprobadas con hashes verificables, sin exponer datos personales.

### 2. Portal Fundación Reciclando Sonrisas (`/fundacion`)
Espacio operativo y de gobernanza exclusivo para el equipo evaluador de la fundación:
- **Resumen (`/fundacion`):** indicadores clave de organizaciones por evaluar, sellos activos, fondos en escrow y evidencias pendientes.
- **Capacitación y sello (`/fundacion/capacitacion`):** revisión del avance de cada organización en *Marketing digital*, *Formulación* y *Contabilidad*, con acciones para otorgar el **Sello RENOVA** o solicitar refuerzo.
- **Campañas e hitos (`/fundacion/campanas`):** auditoría de propuestas, definición interactiva de hitos, plazos y proporciones de desembolso (validación exacta al 100%) y publicación de campañas.
- **Donaciones y escrow (`/fundacion/donaciones`):** trazabilidad de aportes directos recibidos por la fundación, validación AML previa, emisión de certificados de donación y fondeo del escrow.
- **Evidencias y pagos (`/fundacion/evidencias`):** verificación de facturas, actas y fotografías cargadas por las organizaciones para aprobar la liberación de fondos por hito.

### 3. Portal de Micro-Fundaciones (`/postular`)
Accesible desde el botón **Postular proyecto** del encabezado, organizado en una barra superior con **4 pestañas**:
- **Aprendizaje:** ruta obligatoria de 3 cursos (*Marketing digital*, *Formulación* y *Contabilidad*) con módulos interactivos, vista previa imprimible de certificados y desbloqueo progresivo del **Sello RENOVA** (requisito habilitante para postular proyectos).
- **Crear propuesta:** integra el **Asistente de postulación RENOVA (Gemini AI)**, que analiza la idea en lenguaje cotidiano, valida su alineación con los valores ambientales y educativos de Reciclando Sonrisas, prellena el formulario y propone un boceto editable de hitos de desembolso. Incluye adjunto de presupuesto en PDF, resumen lateral y validación del Sello RENOVA.
- **Mis proyectos:** panel de seguimiento con estado del proyecto, meta financiada, fondos liberados vs. en escrow, detalle por hito y carga interactiva de evidencias (fotos de campo, facturas PDF, actas comunitarias y descripción de avances).
- **Perfil:** espacio para crear y editar la ficha de la micro-fundación (contacto, redes sociales, propósito, metas, galería de fotos de campo, historial de proyectos realizados y sección de comentarios/seguimiento con Fundación Reciclando Sonrisas), con persistencia local.

---

## Privacidad y Seguridad (Cero PII en Blockchain)

La plataforma aplica separación estricta entre datos administrativos y trazabilidad pública (`src/lib/privacy.ts`):
- **Off-chain:** correos electrónicos, teléfonos, datos de contacto, actas con nombres y validación AML permanecen exclusivamente fuera de blockchain.
- **On-chain / Público:** solo códigos anónimos de organización (`RNV-2026-XXX`), montos, hitos, estados de aprobación y hashes criptográficos (SHA-256).
- **Fotografía ética:** las guías formativas y validaciones del asistente refuerzan el registro ambiental sin exponer rostros ni identidad de menores.

---

## Identidad Visual

El diseño traduce el sitio oficial de **Reciclando Sonrisas** a una plataforma moderna y accesible:
- **Paleta:** Verde Esmeralda (`#2B6B53`), Papel Reciclado Profundo (`#194444`), Verde Hoja (`#8CB87E`), Salvia Suave (`#E3F0DF`), superficies blancas (`#FFFFFF`) y neutros editoriales (`#F3F3F3`).
- **Texturas y motivos ecológicos:** secciones destacadas y footer con textura táctil de **papel reciclado crujiente** (`public/images/papel-reciclado-verde.png`), bordes orgánicos de **pasto** y motivos vectoriales de **árboles, símbolo 3R (reciclaje) y agua** (`src/components/EcoDecorations.tsx`).
- **Tipografía:** `Plus Jakarta Sans` (titulares display), `DM Sans` (cuerpo y etiquetas en mayúsculas), `Instrument Sans` (menús y botones) y `Red Hat Mono` (montos y hashes).

---

## Stack Tecnológico

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript 5
- **Estilos e íconos:** Tailwind CSS v4 + `lucide-react`
- **Validación:** Zod v4
- **Asistente IA:** Google Gemini REST API (`gemini-3.5-flash-lite` con fallback automático ante alta demanda)
- **Pruebas:** `node --test` (pruebas unitarias de privacidad, validación de hitos y agente IA)
- **Contenedores:** Docker multi-etapa (`node:22-alpine`, Next.js `standalone`) + Docker Compose

---

## Estructura del Proyecto

```text
├── src/
│   ├── app/
│   │   ├── page.tsx                         # Fase 1: Vista Pública
│   │   ├── fundacion/                       # Fase 2: Portal Fundación
│   │   │   ├── page.tsx
│   │   │   ├── capacitacion/page.tsx
│   │   │   ├── campanas/page.tsx
│   │   │   ├── donaciones/page.tsx
│   │   │   └── evidencias/page.tsx
│   │   ├── postular/page.tsx                # Fase 3: Portal Micro-Fundaciones
│   │   └── api/
│   │       ├── campaigns/route.ts           # GET campañas y libro de transparencia
│   │       ├── organizations/route.ts       # GET/POST organizaciones (sin PII público)
│   │       └── agent/analyze-proposal/      # POST análisis de propuestas con Gemini
│   ├── components/
│   │   ├── EcoDecorations.tsx               # Pasto, árboles, símbolo 3R y agua
│   │   ├── ProposalAgentPanel.tsx           # Chat asistente IA RENOVA
│   │   ├── fundacion/                       # Shell del portal fundación
│   │   └── microfundacion/                  # Tabs Aprendizaje, Propuesta, Proyectos y Perfil
│   ├── data/                                # Datos semilla y mocks operativos
│   └── lib/                                 # Privacidad, agente Gemini, almacenamiento y tests
├── public/images/                           # Textura de papel reciclado verde
├── docs/                                    # Guía de diseño, diagramas, Docker y bocetos Stitch
├── Dockerfile
└── docker-compose.yml
```

---

## Instalación y Ejecución Local

### Requisitos previos
- **Node.js `>= 20.0.0`** (recomendado `22 LTS`, indicado en `.nvmrc`)
- **npm `>= 10.0.0`**

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
Copia `.env.example` a `.env.local` y agrega tu clave de Gemini para habilitar el asistente de postulación:

```bash
cp .env.example .env.local
```

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `GEMINI_API_KEY` | Clave API de Google AI Studio para el asistente RENOVA | *(requerida para IA)* |
| `GEMINI_MODEL` | Modelo principal de Gemini | `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODELS` | Lista separada por comas de modelos de respaldo *(opcional)* | `gemini-3.1-flash-lite,gemini-3.5-flash` |
| `NEXT_PUBLIC_STELLAR_NETWORK` | Red Stellar configurada | `TESTNET` |
| `NEXT_PUBLIC_HORIZON_URL` | Endpoint de Horizon | `https://horizon-testnet.stellar.org` |
| `NEXT_PUBLIC_TRUSTLESS_WORK_API_URL` | Endpoint de Trustless Work | `https://dev.api.trustlesswork.com` |
| `NEXT_PUBLIC_COP_PER_USD` | Tasa referencial COP/USDC | `4000` |

### 3. Ejecutar en desarrollo
```bash
npm run dev
```
Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

### Comandos útiles
```bash
npm run typecheck   # Validación de tipos TypeScript
npm run lint        # Revisión con ESLint
npm test            # Pruebas unitarias (privacidad, hitos y agente IA)
npm run build       # Compilación de producción
npm run start       # Servidor de producción local
```

---

## Despliegue con Docker

El repositorio incluye `Dockerfile`, `docker-compose.yml` y `.dockerignore` configurados para compilar Next.js en modo `standalone` (`DOCKER_BUILD=true`) y persistir los datos locales en `./data` y `./public/uploads`.

```bash
# Construir y levantar el contenedor
docker compose up --build -d

# Consultar logs
docker compose logs -f

# Detener el contenedor
docker compose down
```

Para más detalles sobre dependencias y despliegue, consulta [docs/deploy-docker.md](docs/deploy-docker.md).

---

## Documentación Adicional

- Guía de diseño base: [docs/reciclando_sonrisas_guia_de_diseno.md](docs/reciclando_sonrisas_guia_de_diseno.md)
- Flujo del programa RENOVA: [docs/flujo-renova.drawio](docs/flujo-renova.drawio)
- Guía de despliegue Docker: [docs/deploy-docker.md](docs/deploy-docker.md)
- Bocetos de diseño generados en Stitch: `docs/bocetos-stitch/` y `docs/bocetos-stitch-v2/`
