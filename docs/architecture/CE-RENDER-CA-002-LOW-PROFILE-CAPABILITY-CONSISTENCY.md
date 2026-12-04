# CE-RENDER-CA-002 — Consistencia de capacidades del perfil Bajo

Ratificado por el usuario el 30/11/2026 (hora local). Autorización literal: `Listo. CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY autoriza comenzar`.

1. Mantener el perfil gráfico Bajo sin postprocesado general.
2. Conservar Tone Mapping y exposición.
3. Reservar Color Grading para los perfiles que lo soportan conforme a sus contratos.
4. Corregir la nomenclatura del Inspector para representar las capacidades efectivas de cada perfil.
5. Deshabilitar los controles de gradación cuando no resulten aplicables, conservando sus valores configurados.
6. Preservar las rutas existentes de PSX y resaltado editorial.
7. No introducir nuevos pases gráficos, Render Targets ni dependencias.
8. Reconciliar la comprobación de QA con la disposición ratificada, verificando tanto el comportamiento efectivo del Renderer como la información presentada por el Inspector.
9. Conservar las 28 comprobaciones de Play Render y acreditar su cumplimiento en Intel y SwiftShader.
10. Preservar las evidencias satisfactorias anteriores y ejecutar únicamente las regresiones afectadas.

Precedencia: la etiqueta editorial que promete grading en Bajo queda sustituida; se conserva la ruta mínima de LF-THREE-S04-G002. No se cambia el contrato de Shader Graph explícito, PSX, escalado o Outline editorial. No se modifican los recursos de gradación ni las configuraciones de planos de FilmMaker. Evidencias de integridad cromática, compilación, PlayWorld y Radiance ratificadas. CORR-002 permanece abierto.
