<div align="center">
  <img src="public/images/sello-renova.jpg" alt="Sello RENOVA — Fundación Reciclando Sonrisas" width="150" style="border-radius: 50%;" />

  # Plataforma RENOVA — Fundación Reciclando Sonrisas

  **De la capacitación al financiamiento verificable por hitos.**

  [![Demo en Producción](https://img.shields.io/badge/Demo%20en%20vivo-Vercel%20Producci%C3%B3n-1D4E35?style=for-the-badge)](https://renova-pearl-nine.vercel.app)
  [![Next.js 15](https://img.shields.io/badge/Next.js-15.5-2B6B53?style=for-the-badge)](https://nextjs.org/)
  [![Stellar & Trustless Work](https://img.shields.io/badge/Stellar%20Testnet-Trustless%20Work%20V1-8CB87E?style=for-the-badge)](https://www.trustlesswork.com/)
  [![Tests](https://img.shields.io/badge/Pruebas%20Unitarias-27%20pasando-5DC092?style=for-the-badge)](#pruebas-y-calidad)

  **URL en producción:** [https://renova-pearl-nine.vercel.app](https://renova-pearl-nine.vercel.app)
</div>

---

## Misión y Visión del Proyecto

### Misión
Acompañar a organizaciones comunitarias y micro-fundaciones ambientales de Barranquilla y el Atlántico desde su **fortalecimiento formativo** hasta la **ejecución financiada y verificable** de proyectos ecológicos, garantizando que cada donación quede protegida por hitos reales, sin trámites burocráticos complejos y sin exponer datos personales.

### Visión
Convertir a **RENOVA** en el puente de confianza entre la comunidad, la **Fundación Reciclando Sonrisas** y los donantes: un ecosistema de economía circular donde cualquier colectivo local capacitado pueda demostrar su impacto ambiental con evidencias abiertas, recibir recursos de manera segura mediante contratos inteligentes no-custodiales en **Stellar (Trustless Work)** y entregar cuentas claras a toda la sociedad en tiempo real.

---

## El Problema que Resolvemos

Muchas organizaciones ambientales de base tienen proyectos de alto impacto (viveros de mangle, rutas escolares de reciclaje, talleres de economía circular o estaciones de acopio), pero enfrentan tres barreras:
1. **Brecha administrativa:** les cuesta formular presupuestos estructurados o rendir cuentas formales.
2. **Desconfianza del donante:** quien aporta dinero rara vez puede comprobar en qué hito se usó cada peso.
3. **Fricción técnica:** las herramientas blockchain suelen ser difíciles de entender para equipos comunitarios.

**RENOVA resuelve las tres barreras en una sola experiencia amigable:** capacita primero, certifica con el **Sello RENOVA**, protege el dinero en **escrow por hitos** con **Trustless Work**, traduce cada movimiento a un **comprobante PDF sencillo en español** y publica un registro transparente sin PII.

---

## Cómo Funciona RENOVA (Recorrido en 5 Pasos)

```text
1. Fortalecimiento        2. Sello RENOVA         3. Propuesta con IA      4. Custodia por Hitos     5. Transparencia Pública
┌──────────────────┐    ┌──────────────────┐    ┌─────────────────────┐   ┌──────────────────────┐   ┌───────────────────────┐
│ 3 cursos gratis  │ ─▶ │ Credencial       │ ─▶ │ Asistente Gemini +  │ ─▶│ Trustless Work V1 +  │ ─▶│ Evidencias aprobadas, │
│ (Mkt, Proy, Cont)│    │ oficial emitida  │    │ cuenta Stellar (G…) │   │ Varial Wallet + PDF  │   │ comprobantes y ledger │
└──────────────────┘    └──────────────────┘    └─────────────────────┘   └──────────────────────┘   └───────────────────────┘
```

---

## Características y Funciones Implementadas

La plataforma se organiza en **tres experiencias integradas** bajo la identidad visual ecológica de [reciclandosonrisas.com](https://reciclandosonrisas.com/):

### 1. Vista Pública (`/`) — Para Donantes, Aliados y Ciudadanía
- **Hero institucional con Sello RENOVA:** presentación de la plataforma, pilares de economía circular y programa **ECOVIDA**.
- **Bloque de impacto comunitario:** métricas de referencia de Fundación Reciclando Sonrisas (*+18 toneladas recuperadas*, *1.411 voluntarios*, *Programa ECOVIDA*, *100% trazable por hitos*).
- **Recorrido interactivo en 5 pasos:** stepper conectado (y acordeón en móvil) que explica desde la formación hasta la rendición de cuentas.
- **Portafolio de proyectos con fotografías reales:**
  - Carrusel continuo con soporte táctil, mouse y botones accesibles.
  - Etiqueta clara de acceso: **Abierto al público** (cualquier persona puede sumarse) o **Privado · Institucional** (ej. capacitaciones en colegios).
  - Visualización en vivo de las **evidencias aprobadas** por hito.
  - **Bloqueo automático al 100%:** cuando un proyecto alcanza su meta, el botón de donación pasa a estado completado y no permite sobrefinanciación.
  - **Donación protegida en Trustless Work:** conexión con **Varial Wallet**, activación de activo USDC, fondeo en COP/USDC, **prueba de conexión de $0** para validar sin saldo y generación inmediata de comprobante en PDF.
- **Registro público de transparencia:** indicadores de fondos en custodia, liberados y en revisión, filtros por estado, copia de hashes y enlaces directos a **Stellar Expert** sin exponer datos personales.

---

### 2. Portal Fundación Reciclando Sonrisas (`/fundacion`) — Gobernanza y Pagos
Espacio operativo para el equipo evaluador y administrativo de la fundación:
- **Resumen operativo (`/fundacion`):** gráficos interactivos de organizaciones, campañas, evidencias y crecimiento de donaciones por período.
- **Verificación y Sello RENOVA (`/fundacion/capacitacion`):** auditoría del avance en *Marketing digital*, *Formulación de proyectos* y *Contabilidad básica* para otorgar el sello o solicitar refuerzo.
- **Directorio de organizaciones (`/fundacion/organizaciones`):** tabla paginada de micro-fundaciones aprobadas, miembros, proyectos realizados/en curso y opción de **revocar el Sello RENOVA** cuando sea necesario.
- **Campañas e hitos (`/fundacion/campanas`):** validación de propuestas, definición de hitos cuya suma coincide exactamente al 100%, verificación de cuenta receptora Stellar (`G...`) y **canal de comunicación privado 1-a-1** directo hacia cada micro-fundación.
- **Donaciones y respaldo (`/fundacion/donaciones`):**
  - Configuración de cuenta operativa y contraseña de seguridad.
  - Consignación real y verificación `$0` en Trustless Work.
  - Registro manual de aportes, filtros, ordenamiento, **exportación a CSV** y emisión de **Certificados Oficiales de Donación en PDF** estampados con el Sello RENOVA.
- **Pagos y comprobantes (`/fundacion/evidencias`) — Organizado en 3 secciones:**
  1. **Cuenta y seguridad de Fundación:** conexión de **Varial Wallet** y gestión de la **contraseña operativa** cifrada.
  2. **Proyectos y revisión por hitos:** tabla agrupada por proyecto con modal para inspeccionar cada hito, revisar adjuntos (fotos, facturas, cotizaciones, actas), desplegar contratos multi-hito, consignar USDC, aprobar hitos y liberar desembolsos.
  3. **Comprobantes verificables:** historial agrupado por proyecto e hito con visor en español sencillo e impresión en **PDF de 1 página** (sin páginas duplicadas) y descarga en texto.

---

### 3. Portal de Micro-Fundaciones (`/postular`) — Formación, Postulación y Seguimiento
Accesible desde **Postular proyecto**, con **campanita de notificaciones** en tiempo real para mensajes privados de la fundación y nuevos comprobantes:
- **Perfil *(pestaña inicial)*:** creación y edición de la identidad de la micro-fundación, contacto, redes sociales, galería fotográfica de campo, historial de proyectos y seguimiento con la fundación.
- **Aprendizaje:** 3 módulos prácticos interactivos con seguimiento de lecciones, emisión de **certificados en PDF** estampados con el Sello RENOVA y desbloqueo automático de la **Credencial Sello RENOVA** al completar los 3 cursos.
- **Crear propuesta:**
  - **Asistente IA RENOVA (Google Gemini):** recibe la idea en lenguaje cotidiano, valida su afinidad ambiental y educativa con Reciclando Sonrisas, prellena el formulario y genera un borrador editable de hitos.
  - **Cuenta receptora de fondos (`G...`):** campo dedicado y validado donde la micro-fundación registra su dirección pública Stellar donde recibirá los desembolsos (bloquea automáticamente cualquier llave secreta `S...`).
  - Adjunto de presupuesto en PDF y verificación de Sello RENOVA activo.
- **Mis proyectos:** avance financiero, carga de evidencias por hito (fotos, facturas PDF, actas) y **consulta/impresión en PDF de los comprobantes de pago** emitidos por Trustless Work buscando por Sello RENOVA, Contract ID (`C...`) o cuenta receptora (`G...`).

---

## Integración Real con Trustless Work & Stellar Testnet

La plataforma se integra directamente con la **API V1 de Trustless Work** y **Stellar Horizon (Testnet)** manteniendo un modelo **100% no-custodial**:

| Acción | Endpoint interno | Función |
| --- | --- | --- |
| Desplegar contrato multi-hito | `POST /api/trustless-work/deploy` | Crea el escrow multi-release con hitos y cuenta receptora (`G...`). |
| Consignar fondos en custodia | `POST /api/trustless-work/fund` | Fondea el contrato en USDC Testnet. |
| Registrar evidencia por hito | `POST /api/trustless-work/milestone-status` | Guarda el estado y huella SHA-256 de evidencia en cadena. |
| Aprobar hito | `POST /api/trustless-work/approve` | Aprueba el cumplimiento del hito con autorización de Fundación. |
| Liberar desembolso | `POST /api/trustless-work/release` | Transfiere el tramo USDC directamente a la cuenta receptora. |
| Enviar transacción firmada | `POST /api/trustless-work/send-transaction` | Transmite el XDR firmado en Varial Wallet y genera el comprobante. |
| Activar activo USDC (Trustline) | `POST /api/trustless-work/trustline` | Construye operación nativa `ChangeTrust` con `@stellar/stellar-sdk`. |
| Verificación en cadena ($0) | `POST /api/trustless-work/verify-connection` | Ejecuta `Operation.manageData` de $0 para probar firma, red y PDF sin gastar USDC. |
| Consultar contrato / cuenta | `GET /api/trustless-work/escrow` | Verifica estado on-chain del escrow (`contractIds[]`) y trustline USDC. |

> **Comprobantes entendibles para humanos:** cada transacción genera un documento claro en español explicando *qué pasó*, *dónde está el dinero* y *cuál es el siguiente paso*, imprimible en **PDF de 1 sola página** con el **Sello RENOVA**.

---

## Seguridad y Privacidad por Diseño

- **Cero PII en Blockchain (`src/lib/privacy.ts`):** antes de enviar cualquier carga a Stellar o Trustless Work se validan y bloquean correos, cédulas, teléfonos y claves privadas. En cadena solo viajan códigos anónimos (`#RNV-2026-XXX`), montos, hitos y hashes SHA-256.
- **Protección contra llaves secretas:** tanto el cliente como el servidor detectan y rechazan cualquier llave secreta Stellar (`S...`, 56 caracteres). Las transacciones siempre se firman del lado del usuario mediante **Varial Wallet**.
- **Contraseña operativa de Fundación (`src/lib/foundationAuth.ts`):**
  - Cifrada en servidor con `crypto.scryptSync` + sal aleatoria de 16 bytes + comparación `timingSafeEqual`.
  - Bloqueo temporal por fuerza bruta tras 5 intentos fallidos.
  - Persistencia compatible con entornos *serverless* (Vercel) mediante cookie `HttpOnly` firmada con `HMAC-SHA256` (contiene únicamente el hash cifrado, nunca texto plano) y respaldo opcional por variable de entorno.

---

## Identidad Visual Ecológica

Inspirada directamente en la línea gráfica real de [reciclandosonrisas.com](https://reciclandosonrisas.com/):
- **Paleta botánica:** Verde Bosque (`#1D4E35`), Esmeralda Botánico (`#2B6B53`), Verde Hoja (`#8CB87E`), Menta Eco (`#5DC092`), Acento Cálido Sonrisa (`#FFBC7D`), Lienzo Crema (`#FCFCF7`) y Carbón Orgánico (`#1D1E1B`).
- **Tipografía:** `VolkswagenSerial` (titulares), `DM Sans` (lectura y cuerpo), `Instrument Sans` (etiquetas y controles) y `Red Hat Mono` (cifras y códigos con `tabular-nums`).
- **Sello RENOVA:** emblema oficial diseñado para la plataforma, integrado en el Hero, recorrido, certificados de formación, certificados de donación en PDF, comprobantes de pago y favicon circular del navegador.
- **Accesibilidad:** contraste WCAG AA/AAA, soporte de navegación por teclado, estados `:focus-visible`, áreas táctiles mínimas y respeto a `prefers-reduced-motion`.

---

## Stack Tecnológico

- **Frontend y Backend:** Next.js 15 (`15.5.31`, App Router) · React `19.1.10` · TypeScript 5
- **Estilos e íconos:** Tailwind CSS v4 · `lucide-react`
- **Blockchain & Escrow:** Trustless Work REST API V1 · `@stellar/stellar-sdk` · `@stellar/freighter-api` (compatible con **Varial Wallet**)
- **Inteligencia Artificial:** Google Gemini REST API (`gemini-3.5-flash-lite` con respaldo automático entre modelos ante alta demanda)
- **Validación:** Zod v4
- **Pruebas:** `node --test` (27 pruebas unitarias automatizadas)
- **Despliegue:** Vercel (producción activa) + soporte Docker (`standalone`)

---

## Estructura del Proyecto

```text
├── public/
│   ├── favicon.ico                          # Favicon circular Sello RENOVA
│   ├── fonts/                               # Fuente VolkswagenSerial
│   └── images/
│       ├── sello-renova.jpg                 # Emblema oficial Sello RENOVA
│       └── projects/                        # Fotografías representativas de proyectos
├── src/
│   ├── app/
│   │   ├── page.tsx                         # Vista Pública (/)
│   │   ├── icon.png & apple-icon.png        # Iconos de pestaña y dispositivos
│   │   ├── postular/page.tsx                # Portal de Micro-Fundaciones (/postular)
│   │   ├── fundacion/                       # Portal Fundación Reciclando Sonrisas
│   │   │   ├── page.tsx                     # Resumen y analítica
│   │   │   ├── capacitacion/page.tsx        # Verificación y Sello RENOVA
│   │   │   ├── organizaciones/page.tsx      # Directorio y revocación de sello
│   │   │   ├── campanas/page.tsx            # Campañas, hitos y chat privado 1-a-1
│   │   │   ├── donaciones/page.tsx          # Donaciones, certificados PDF y Trustless Work
│   │   │   └── evidencias/page.tsx          # Pagos en 3 secciones y comprobantes PDF
│   │   └── api/
│   │       ├── agent/analyze-proposal/      # Asistente IA RENOVA (Gemini)
│   │       ├── campaigns/                   # Campañas y registro de transparencia
│   │       ├── fundacion/security/          # Contraseña operativa (scrypt + HMAC cookie)
│   │       ├── messages/                    # Mensajería privada 1-a-1 y notificaciones
│   │       ├── organizations/               # Organizaciones (sin PII público)
│   │       ├── receipts/                    # Comprobantes Trustless Work
│   │       └── trustless-work/              # deploy, fund, approve, release, trustline, verify ($0), escrow
│   ├── components/
│   │   ├── Header.tsx, HeroSection.tsx, ImpactStrip.tsx, JourneyTabs.tsx
│   │   ├── ProjectsShowcaseSection.tsx, TransparencyTable.tsx, Footer.tsx
│   │   ├── fundacion/                       # Shell, store y gráficos operativos
│   │   ├── messages/                        # Chat privado 1-a-1 y campanita de notificaciones
│   │   ├── microfundacion/                  # Perfil, Aprendizaje, Propuesta y Mis proyectos
│   │   └── stellar/                         # Varial Wallet, TrustlessWorkEscrowPanel y comprobantes PDF
│   └── lib/
│       ├── foundationAuth.ts                # Seguridad scrypt + cookie HttpOnly firmada
│       ├── privacy.ts                       # Bloqueo de PII, llaves S... y conversión COP/USDC
│       ├── renovaAgent.ts                   # Cliente Gemini con fallback automático
│       ├── trustlessWork.ts                 # Esquemas y cliente Trustless Work V1
│       ├── storage/repository.ts            # Persistencia JSON (local y /tmp en Vercel)
│       └── __tests__/                       # 27 pruebas unitarias
├── Dockerfile & docker-compose.yml
└── docs/                                    # Diagramas, guía de diseño y bocetos
```

---

## Instalación y Ejecución Local

### Requisitos previos
- **Node.js `>= 20.0.0`** (recomendado `22 LTS`)
- **npm `>= 10.0.0`**
- Extensión **Varial Wallet** (o Freighter) configurada en red **Stellar Testnet** para firmar transacciones.

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
Copia `.env.example` a `.env.local` y completa tus claves API:

```bash
cp .env.example .env.local
```

| Variable | Descripción | Valor por defecto / Notas |
| --- | --- | --- |
| `TRUSTLESS_WORK_API_KEY` | Clave API de Trustless Work (`x-api-key`) | *(requerida para escrows reales)* |
| `NEXT_PUBLIC_TRUSTLESS_WORK_API_URL` | Endpoint REST de Trustless Work | `https://dev.api.trustlesswork.com` |
| `NEXT_PUBLIC_STELLAR_NETWORK` | Red Stellar activa | `TESTNET` |
| `NEXT_PUBLIC_HORIZON_URL` | Endpoint Stellar Horizon | `https://horizon-testnet.stellar.org` |
| `NEXT_PUBLIC_COP_PER_USD` | Tasa referencial COP/USDC | `4000` |
| `GEMINI_API_KEY` | Clave de Google AI Studio para el asistente RENOVA | *(requerida para IA)* |
| `GEMINI_MODEL` | Modelo principal de Gemini | `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODELS` | Modelos de respaldo ante saturación *(opcional)* | `gemini-3.1-flash-lite,gemini-3.5-flash` |
| `FOUNDATION_OPERATIONAL_PASSWORD` | Contraseña operativa fija para producción *(opcional)* | *(configurable desde la UI)* |

### 3. Iniciar en modo desarrollo
```bash
npm run dev
```
Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

---

## Pruebas y Calidad

```bash
npm run typecheck   # Validación estricta de tipos TypeScript
npm run lint        # Reglas ESLint / Next.js
npm test            # 27 pruebas unitarias (privacidad, seguridad, hitos, IA y Trustless Work)
npm run build       # Compilación de producción
```

Las 4 suites de prueba cubren:
- **`foundationAuth.test.ts`:** rechazo de contraseñas débiles y llaves secretas `S...`, cifrado `scrypt`, bloqueo por fuerza bruta y verificación mediante cookie `HttpOnly` firmada entre contenedores *serverless*.
- **`privacy.test.ts`:** validación exacta de hitos al 100%, conversión COP/USDC, bloqueo de PII y llaves secretas, y hash SHA-256.
- **`renovaAgent.test.ts`:** instrucciones de marca Reciclando Sonrisas, normalización de hitos, validación ambiental y fallback automático ante errores `503`.
- **`trustlessWork.test.ts`:** contratos V1 multi-release, protección PII previa al despliegue y cabecera `x-api-key`.

---

## Despliegue

### Vercel (Producción activa)
La aplicación está optimizada para **Vercel** (`https://renova-pearl-nine.vercel.app`):
- En entornos *serverless* (`process.env.VERCEL`), el almacenamiento temporal se redirige automáticamente a `/tmp/renova-data` y la contraseña operativa de Fundación se sincroniza de forma segura mediante cookie `HttpOnly` firmada con `HMAC-SHA256`.
- Configura las variables de entorno en **Settings → Environment Variables** y despliega con `vercel deploy --prod`.

### Docker (Auto-hospedaje)
También puedes levantar la plataforma en contenedores usando `Dockerfile` y `docker-compose.yml` (modo `standalone` con persistencia en `./data` y `./public/uploads`):

```bash
docker compose up --build -d
```

Consulta [docs/deploy-docker.md](docs/deploy-docker.md) para más detalles.

---

## Contacto Institucional

- **Organización:** Fundación Reciclando Sonrisas
- **Ubicación:** Cra. 42 #79c-27, Las Mercedes · Barranquilla, Atlántico, Colombia
- **Sitio web:** [https://reciclandosonrisas.com/](https://reciclandosonrisas.com/)
- **Correo:** `info@reciclandosonrisas.com` · **Instagram:** `@reciclandosonrisas`
