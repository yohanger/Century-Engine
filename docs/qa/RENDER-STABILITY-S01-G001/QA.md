# QA — Render Stability S01 G001

Fecha: 30/11/2026. Implementación parcial, Gate abierto. Entrada: CORR-004 PARTIAL SOURCE_BASELINE (5,425 archivos); CRC y SHA-256 verificados contra entrega anterior. Equivalencia con equipo Windows posterior a CORR-004 no verificada. No se modifica vendor/century-radiance. CR-CA-030 permanece vigente; catálogo de luces, orientación SkyMap, View Modes y obligaciones de materiales fuera de alcance.

## Evidencia y cambios

- El host no coordinaba explícitamente la liberación de adaptadores de la generación perdida durante webglcontextlost, antes de restaurar Three.js. Renderer y sesión ahora escuchan eventos del canvas, suspenden dibujo y trabajo incompatible, liberan los recursos correspondientes y reutilizan la recuperación pública de Radiance. También se invalidan consultas temporales GPU de la generación perdida. Esto acredita un defecto de integración estático; no acredita la causa de las pérdidas espontáneas del controlador.
- La sesión separa el cielo configurado de la validez de capturas, atlas y archivos construidos; los errores de restauración no se marcan como resultados válidos. Las luces móviles no requieren importar nuevamente el entorno si la revisión de iluminación construida no cambia.
- Build All posee token de cancelación, exclusión de construcciones concurrentes y comprobación de revisiones antes de publicación. Se preserva el archivo previo persistido y se evita el descarte incondicional de composición durante construcción. No se acredita atomicidad óptica completa de todas las etapas, ni continuidad de una imagen válida durante pérdida física del contexto.
- WorldSettingsPanel expone diagnósticos de pérdidas/restauraciones, generaciones, revisión y estado ambiental. No se incorporan dependencias ni nuevos recorridos globales por frame para diagnóstico. Costes reales de memoria, tiempos GPU y liberación acumulada pendientes de medición.

## Resultados ejecutados

| Medio | Resultado |
|---|---|
| Node: test-radiance-integration.mjs | 25/25 PASS (17 anteriores + 8 adicionales) |
| Node: test-qa-http-transport.mjs | 22/22 PASS |
| Sintaxis de JS, bloques Vue y fixture HTML | 7/7 PASS |
| Transpilación independiente CPU Radiance | PASS con tsc del entorno, no toolchain bloqueado exacto |
| npm ci offline | BLOQUEADO: zip-stream@4.1.1 no disponible en caché |
| npm ci online | Interrumpido por límite de ejecución, sin diagnóstico concluyente |
| npm run build | BLOQUEADO: vite no encontrado |
| Electron/WebGL | ENVIRONMENT: falta Vite. 60 comprobaciones preparadas, ninguna ejecutada |
| QA Windows, GPU Intel, SwiftShader, benchmark | NO VERIFICADO |

Las pruebas Node de sesión usan registros reales y dobles controlados de GPU/adaptadores; no sustituyen pruebas gráficas. Los resultados originales del fixture se conservan; se añaden seis comprobaciones de pérdida real y recuperación mediante WEBGL_lose_context. Presupuesto de ejecución del fixture ampliado a 180 s para las fases gráficas, sin relajar aserciones. Modos explícitos de GPU validan identidad reportada. No se cambia package.json o lockfile.

## QA local (CMD)

Aplicar CHANGE sobre CORR-004 exacto, o extraer SOURCE_BASELINE. Si no existen dependencias instaladas: npm ci. Si falta dist de la biblioteca: npm ci --prefix vendor/century-radiance y npm run build --prefix vendor/century-radiance. Ejecutar npm run build; npm run test:suite -- radiance-integration; node --test scripts/test-qa-http-transport.mjs; npx --no-install electron --version. Ejecutar el runner radiance-integration-electron por separado con LF_RADIANCE_HOST_GPU=swiftshader y luego intel. Limpiar variables al concluir. Probar manualmente alternar luces de distinta movilidad, construir, cancelar, editar durante construcción, entrar/salir Play y consultar Lighting Info. Registrar diagnósticos y errores reales, tiempos y consumo si se mide.

## Trazabilidad

R01 parcial: omisiones estáticas comprobadas, causa espontánea no acreditada. R02/R04 implementación y pruebas Node PASS, GPU pendiente. R03/R09 parcial: recuperación y preservación implementadas, visual pendiente. R05/R06/R07 parcial: coordinación, cancelación y revisión; publicación y conservación visual integral pendientes. R08 parcial: regresión de luces móviles PASS, movilidad y render real pendientes. R10 parcial: liberación de generación y cancelación; estrés y medición pendientes. R11 implementado, UI sin QA local. R12 parcial: Node y sintaxis PASS, build y GPU bloqueados. No aprobado ni cerrado. Ledger actualizado después de implementar y ejecutar QA (desviación del orden documental); contrato registrado antes de código.
