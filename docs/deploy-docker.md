# Dependencias, entorno aislado y despliegue con Docker — Plataforma RENOVA

## Sobre el entorno virtual en Next.js / Node.js

Este proyecto está construido en **Next.js 15 + React 19 + TypeScript (Node.js)** (no utiliza Python).  
En el ecosistema de Node.js, el equivalente exacto a `venv` + `requirements.txt` de Python es:

- **Archivo de dependencias (`requirements`):** `package.json` y `package-lock.json` (versiones exactas y reproducibles).
- **Entorno aislado local:** `node_modules/` (cada proyecto instala sus propias librerías de forma local) + `.nvmrc` (fija Node.js 22 LTS).
- **Entorno aislado para despliegue:** `Dockerfile` + `docker-compose.yml` + `.dockerignore` (compila Next.js en modo `standalone` dentro de un contenedor limpio `node:22-alpine`).

## Dependencias principales del proyecto

| Paquete | Versión | Rol |
| --- | --- | --- |
| `next` | `15.3.3` | Framework web SSR/API (`output: "standalone"`) |
| `react` / `react-dom` | `19.1.0` | Interfaz de usuario |
| `lucide-react` | `^0.511.0` | Iconografía |
| `zod` | `^4.6.7` | Validación de formularios y APIs |
| `tailwindcss` / `@tailwindcss/postcss` | `^4` | Estilos y sistema de diseño Reciclando Sonrisas |
| `typescript` | `^5` | Tipado estático |

**Runtime requerido:** Node.js `>= 20.0.0` (recomendado `22 LTS`, definido en `.nvmrc`) y npm `>= 10.0.0`.

## Variables de entorno

Copia `.env.example` a `.env.local` (o `.env` en tu servidor) y configura al menos `GEMINI_API_KEY` para el asistente de postulación RENOVA.

## Comandos para ejecutar y desplegar con Docker

```bash
# 1. Construir y levantar el contenedor con Docker Compose
docker compose up --build -d

# 2. Ver logs en tiempo real
docker compose logs -f

# 3. Detener el servicio
docker compose down
```

También puedes construir y correr la imagen directamente sin Compose:

```bash
docker build -t renova-plataforma .
docker run -p 3000:3000 --env-file .env.local -v "$(pwd)/data:/app/data" renova-plataforma
```

La aplicación quedará disponible en `http://localhost:3000`.
