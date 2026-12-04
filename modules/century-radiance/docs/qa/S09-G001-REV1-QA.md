# S09 — ejecución inicial parcial

## Entradas y autoridad

Host source_baseline29.zip, SHA-256 50e9c2308c3f05bdb7133e9cce6e001535201a9dab105360c42002bd4c97fb85, 4944 archivos. CR-CA-020 SOURCE_BASELINE SHA-256 0b26f78716c2ce442db09f4f59c03bdc3d590a4df9f7a2e91d6b126d24732f3d, 491 archivos, 490/490 manifiesto, reconciliado sobre el vendor anterior. No cambios locales no publicados verificados. UE4.1: LevelEditorToolBar.cpp BuildLightingOnly y calidades; WorldSettings.h FLightmassWorldInfoSettings. Sin copiar código UE.

## Auditoría de rutas y conflictos

- nodes/light.js: identidad del emisor y helpers; Timeline y events/play-light.js modifican instancias nativas. scene/environment.js y World gestionan emisores meteorológicos. render/lightlib.js conserva decay=1 en normalización anterior; Radiance usa decay=2. ThreeLightingAdapter crea emisores propios y rechaza luces nativas equivalentes. No instanciarlo sobre escena activa sin adaptación acreditada de identidad, atenuación, sombras y máscaras baked.
- render/chunks.js modifica ShaderChunk global y customProgramCacheKey; render/pbr.js instala hooks propios. BakeRuntime consume lightmaps y SH anteriores; aislar por contribución antes del traspaso. core/state/bake.js ya publica/cancela/restaura recursos, reutilizar.
- LookPipeline en render/look.js posee SSR, GTAO, exposición, Bloom, salida y otros efectos. No duplicar compositor ni eliminar efectos no equivalentes. PerfMonitor/GpuTimer ya mide pases; no anidar TIME_ELAPSED. World, RectArea, volumétricos, auxiliares y scripts conservan funciones.
- ScenePanel, Toolbar, postvolume y perfiles .post existentes deben extenderse. Exportador y package runtime requieren integración real de activos; no acreditada. WebGPU preservado deprecated.
- Three 0.186.1 MIT, TypeScript 5.9.3 Apache-2.0 y Vite 6.4.4 MIT host; Vite 6.4.6 vendor. Lockfiles sin cambios. No dependencias nuevas. Licencias según lock, no auditoría legal exhaustiva.

## Implementación y límites

API browser v1 en vendor/adapters/browser.ts, Worker de fuente, sesión de inspección explícita en SceneGraph, compartida por Editor y GameGraph. Mapeo diagnóstico de luces compatibles y observaciones de incompatibilidad; geometría compartida, Worker espacial real, límites de inspección de 32 MiB de datos crudos, exclusiones de geometría/material y aproximación de material constante declaradas. No es un inventario persistente ni datos de bake. No registra automáticamente por frame, ni cambia proveedor óptico, ni crea luces de render duplicadas. Vite dedupe Three y fingerprint incluye fuentes del módulo. Versiones host/vendor conservadas para esta ejecución parcial. Build editorial, World Settings, nodos nuevos, transferencia óptica, persistencia/exportación y paridad visual pendientes. No optimización antes de R01 heredado.

## QA

- Fronteras vendor y núcleo TypeScript 5.8.3 alternativo: PASS; API pública TS strict alternativa: PASS.
- Node integración 7/7; vendor 136/136; smoke host 25/25; history-scene-graph-synchronization 7/7. Total 175 ejecuciones aprobadas; backend de prueba para inicialización Node, Worker real. No equivalen a QA gráfico.
- npm ci --offline --ignore-scripts: ENOTCACHED zip-stream 4.1.1. npm run build: vite not found. Runner Electron: bloqueado antes de fixture por falta de Vite. No PASS gráfico ni build exacto.
- Fixture Electron añadido con 12 comprobaciones previstas; no ejecutadas. Validar sobre dependencias exactas.
- S09-R01/R04/R08/R09 parciales; S09-R02/R03/R05/R06/R07 pendientes. S08 R01–R08 conservan estados de entrada; regresión GPU de seis fases pendiente. S10 bloqueado.

## QA local desde raíz del motor

npm ci (si no instalado); cd vendor/century-radiance; npm ci; npm run verify:manifest; npm run build; cd ../..; npm run test:suite -- radiance-integration; npm run test:suite -- radiance-integration-electron; npm run build. Obtener benchmark de referencia en playground S06 equivalente, Visual Composition OFF, seis fases, 540 GPU válidas; conservar criterios anteriores. No solicitar aprobación de cierre por esta revisión.
