# Frontend — Viza Design (Programación Web 2 · Grupo 4)

Frontend desarrollado en **Angular 22** para el sistema de gestión del taller de letreros **Viza Design**, basado en el diseño de Figma `VizaDesign` y conectado al backend ASP.NET Core (`http://localhost:5110`).

## Características principales

- **Diseño basado en Figma `VizaDesign`**: identidad en rojo carmesí (`#FB0102`), blanco/negro, tipografía `Inter` + `Krona One`, esferas decorativas rubí y pantalla de login diagonal con los assets originales.
- **Crystal Clear Glass Sidebar**: barra lateral de vidrio translúcido (`backdrop-filter`) con colapso tipo *rail*, menú adaptable móvil y gradiente activo rojo.
- **Modo Claro / Modo Nocturno**: cambio instantáneo con persistencia en `localStorage` (`viza_theme`) y detección automática de preferencia del sistema.
- **Skeleton Shimmer**: estados de carga animados en tablas, tarjetas, grillas y formularios.
- **Seguridad y roles**: JWT interceptor, guards de autenticación y rol, soporte OAuth (`Google`, `GitHub`, `Discord`), cambio de contraseña y regla **RNF_06** (oculta precios, costos y montos a `Disenador` y `PersonalTaller`).

## Reparto de módulos implementados

| Integrante | Módulos | Estado |
| :--- | :--- | :---: |
| **Carlos Abraham Viza Huarachi** | `core/`, `shared/`, `autenticacion/`, `usuarios/` | ✅ Implementado |
| **Gabriel Elvis Solano Cruz** | `clientes/`, `pedidos/` (incluye `proformas`) | ✅ Implementado |
| **Melany Abel Peralta** | `disenos/`, `produccion/`, `equipos/` | ✅ Implementado |
| **Liz Katherin Castro Arenas** | `inventario/` (materiales, categorías, almacenes, stock, movimientos) | ✅ Implementado |
| Mihael Rodrigo Calvetty Maigua | `proveedores/`, `compras/`, `reportes/` | ✅ Implementado |
| Yeltsin Pool Sardina Bautista | `finanzas/`, `comunicaciones/`, `notificaciones/` | ⏭️ Omitido a solicitud |

## Cómo ejecutarlo

```bash
npm install
npm install @microsoft/signalr
npm start
```

La aplicación corre en `http://localhost:4200` y se conecta al backend configurado en `src/environments/environment.ts` (`http://localhost:5110`).

## Build de producción

```bash
npm run build
```
