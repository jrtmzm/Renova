---
name: "Reciclando Sonrisas — Sistema de Diseño"
description: "Guía de diseño orgánica, luminosa y comunitaria para la plataforma de postulaciones a donaciones de proyectos ambientales de Fundación Reciclando Sonrisas."
---

## Overview

Este sistema de diseño traduce la identidad visual de **Fundación Reciclando Sonrisas** a una plataforma web de postulaciones para donaciones de proyectos ambientales. El estilo combina **claridad editorial moderna** con una estética **orgánica y comunitaria**: fondos blancos luminosos, acentos en verde bosque y verde menta, formas redondeadas acogedoras y fotografía real de impacto en campo.

La interfaz debe transmitir **confianza institucional, cercanía territorial y transparencia**, facilitando tanto a organizaciones locales postular sus iniciativas como a aliados y donantes comprender el impacto medible de cada proyecto.

## Colors

La paleta parte de los colores institucionales de las diapositivas: **Verde Bosque** (`#1D4E35`) como ancla de autoridad y legibilidad, **Verde Menta** (`#5DC092`) para destacar logros y fortalezas, **Salvia Suave** (`#BFE3D2`) para píldoras y contenedores informativos, y **Crema Cálida** (`#F6F4DF`) para paneles de apoyo y tarjetas.

- **Brand Tokens:** Conservan los tonos exactos de la marca para elementos gráficos, ondas decorativas, insignias e ilustraciones.
- **Semantic Roles (Light):** Garantizan contraste accesible WCAG AA (mínimo 4.5:1) en textos, botones, formularios y métricas sobre fondos claros.

```yaml
colors:
  forest-green: "#1D4E35"
  mint-emerald: "#5DC092"
  sage-pill: "#BFE3D2"
  warm-cream: "#F6F4DF"
  light:
    primary: "#1D4E35"
    on-primary: "#FFFFFF"
    primary-container: "#BFE3D2"
    on-primary-container: "#0F1F18"
    secondary: "#006C49"
    on-secondary: "#FFFFFF"
    secondary-container: "#E5F8ED"
    on-secondary-container: "#0F1F18"
    tertiary: "#2A6A4B"
    on-tertiary: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFFFFF"
    on-background: "#0F1F18"
    surface: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FDFCF8"
    surface-container: "#F6F4DF"
    surface-container-high: "#E5F8ED"
    on-surface: "#0F1F18"
    on-surface-variant: "#3A4A42"
    outline: "#717972"
    outline-variant: "#C0C9C1"
```

## Typography

Se utiliza una pareja tipográfica de alto contraste y calidez disponible en Google Fonts: **Wix Madefor Display** para titulares expresivos y cifras de impacto, combinada con **Instrument Sans** para párrafos, formularios y etiquetas de navegación, y **Red Hat Mono** para códigos de seguimiento o datos tabulares.

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

La estructura emplea una **cuadrícula fluida de 12 columnas** en escritorio con ancho máximo contenido (`1200px`) y márgenes generosos que permiten respirar a las fotografías y tarjetas de proyectos. En móvil y tableta colapsa a 4 y 8 columnas respectivamente, manteniendo siempre una escala estricta de **8px** (con paso medio de 4px para microajustes internos).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

La jerarquía visual se construye principalmente mediante **capas tonales y bordes sutiles**, evitando sombras pesadas que recarguen la lectura. Las tarjetas sobre fondo blanco usan superficies en crema cálido (`surface-container`) o blanco marfil (`surface-container-low`) con un borde fino de contorno suave (`outline-variant`), reservando sombras ambientales muy difusas tintadas en verde oscuro únicamente para modales o tarjetas interactivas destacadas al pasar el cursor.

## Shapes

El lenguaje de formas es **orgánico, amable y accesible**, heredado de las ondas y píldoras de la presentación. Los botones principales, etiquetas de ejes de gestión y barras de progreso utilizan bordes completamente redondeados (`full`), mientras que las tarjetas de proyectos, campos de formulario y marcos de fotografía emplean radios amplios (`md` y `lg`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 24px
  xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

El movimiento acompaña la narrativa ecológica con transiciones **suaves, naturales y sin estridencias**. Los estados interactivos en botones y campos responden de forma inmediata, mientras que la entrada de tarjetas, modales y barras de porcentaje se desacelera progresivamente. Se respeta siempre `prefers-reduced-motion` y solo se animan `transform` y `opacity`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tono de voz:** Cercano, esperanzador y riguroso. Habla de comunidades, territorio e impacto medible sin tecnicismos innecesarios ni promesas vagas.
- **Capitalización:** Tipo oración (*sentence case*) en titulares, botones y etiquetas de formulario; mayúsculas solo en siglas reconocidas (ODS, MVP, RENOVA).
- **Terminología:** Usar de forma consistente *postulación* (no "aplicación"), *iniciativa ambiental* o *proyecto*, *aliado/donante* y *organización local*.
- **Etiquetas de acción:** Verbos claros orientados al resultado, como *"Postular proyecto"*, *"Enviar postulación"* o *"Explorar impacto"*, evitando genéricos como *"Aceptar"* o *"Enviar"*.
- **Estados vacíos y errores:** Mensajes constructivos que indiquen qué falta y cómo corregirlo en el formulario (por ejemplo, *"Adjunta el presupuesto estimado en PDF para continuar con tu postulación"*).
- **Cifras y unidades:** Separador de miles con punto (ej. `20.159 kg`, `1.905 árboles`) y porcentajes sin decimales para fortalezas y brechas.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
