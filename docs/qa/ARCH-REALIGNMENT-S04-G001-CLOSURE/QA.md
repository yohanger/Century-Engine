# S04-G001 — Cierre excepcional (29/11/2026)

Autoridad: CR-CA-026 ratificado por el titular. Entrada REV5, SHA-256 `a95ce930f975eaac7d8822f453457163b13f992c92c3fdd255034f9a21f355e3`, 5018 archivos; CRC y hashes de entrega verificados. La fuente local exacta no se ha recibido; la carpeta de los logs se denomina S02, aunque los resultados de las pruebas concuerdan con REV5. No se acredita equivalencia de todos los archivos locales.

## Evidencias locales conservadas
- LOCAL-01.txt: npm ci instala 505 paquetes; 21 vulnerabilidades (7 moderadas, 13 altas, 1 crítica), advertencias de dependencias; 37/37 focales y suite 51/53. G004-07 `finiteVector is not defined`; G004-15 no coincide con `Orbitar alrededor de la selección`. Primer build interrumpido.
- LOCAL-02.txt: Node 26.13.1, Electron 44.5.1, Vite 6.4.4. Build Editor PASS (918 módulos, 1m08s), Runtime PASS (423 módulos, 21.52s). Runner Electron FAIL, exit 4294967295 sin stdout/stderr, causa no determinada.
- LOCAL-03.txt: reitera resultados y acredita conexión Vite durante electron:dev. CSP insegura en desarrollo y tres avisos X4000 sobre f_lfMetricGlyph. No se acredita que las advertencias desaparezcan en producción.
- Titular confirma «EL abre en esa forma.» y, tras instrucciones para First Person, Play, mutación del Inspector y Stop, «Todo funciona normal.» QA manual satisfactorio reportado; sin reproducción independiente, métricas ni evidencia granular de cada caso.

## Límites y decisión
R01–R03 QA parcial; R04 consolidación aprobada con fallos de cámara/Viewport; R05 paridad y QA por efecto no acreditados; R06 en fuente y auditoría estática REV5; R07 integridad vendor 523/523 previamente acreditada; R08 cierre excepcional con QA incompleto. Persistencia física, guardado/restauración, exportación, rendimiento CPU/GPU/RAM, ausencia de fugas y casos de error/cancelación no quedan acreditados integralmente. Regresiones históricas y evidencias previas conservadas. La hipótesis de portabilidad Linux/Windows del runner no es causa raíz confirmada. No se ejecutan cambios de dependencias ni se silencian pruebas.

S04: aprobado y cerrado documentalmente por excepción. S05: desbloqueado, no autorizado. No se transfieren automáticamente las incidencias de S04. Sin cambios de implementación.
