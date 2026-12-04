# Roadmap · Century Radiance Generation II

| Sprint | Objetivo | Estado |
|---|---|---|
| S00 | Fundación independiente, lifecycle, WebGL 2, Worker, QA y contratos | APROBADO Y CERRADO POR TITULAR · QA PENDIENTE CONSERVADO |
| S01 | Scene Registry & Spatial Acceleration | APROBADO Y CERRADO POR TITULAR · QA LOCAL ACREDITADO |
| S02 | Direct Lighting y sombras | APROBADO Y CERRADO POR TITULAR · QA PENDIENTE CONSERVADO |
| S03 | Lightmass editorial explícito | APROBADO Y CERRADO · QA PENDIENTE CONSERVADO |
| S04 | Lightmaps, publicación y consumo | APROBADO Y CERRADO POR TITULAR · QA GRÁFICO PENDIENTE PRESERVADO |
| S05 | Indirect Lighting Cache y SH | APROBADO Y CERRADO POR TITULAR · QA LOCAL FUNCIONAL · PENDIENTES PRESERVADOS |
| S06 | Sky Light, IBL, Reflection Environment | APROBADO Y CERRADO POR TITULAR · CORR-006 REV4 QA LOCAL PASS · LÍMITES PRESERVADOS |
| S07 | Visual Composition; evaluar AO, exposición, Tone Mapping, Bloom, Color Grading y Post Process Volumes | APROBADO Y CERRADO · EXCEPCIÓN CR-CA-018 · REGRESIÓN GAMEPLAY A S08 |
| S08 | Performance & Stability; evaluar sombras avanzadas y SSR condicionado; regresión R09 S07 obligatoria | CERRADO EXCEPCIONAL · CR-CA-020 · R01–R08 TRASLADADOS NO COMPLETADOS |
| S09 | Integración nativa y sustitución por contribución; Build, World Settings, nodos y paridad conforme a CR-CA-019; R01–R08 de S08 obligatorios por CR-CA-020 | APROBADO · CERRADO EXCEPCIONALMENTE · PENDIENTES CONSERVADOS |
| S10 | Century Runtime parity & release | NO AUTORIZADO |

Century Runtime sustituirá la denominación Century Player mediante un Gate propio o el Gate futuro que lo autorice expresamente. La intervención deberá cubrir identidad visible, paquetes, ejecutables, directorios, compilación, exportadores, documentación, interfaces y pruebas, además de la separación efectiva Editor/Runtime/Core. Las escenas, recursos, formatos y funciones existentes deberán conservarse.

La ejecución de S09 se reanudó mediante S05 del host por CR-CA-027. S09 sigue abierto. La evidencia de Windows, los cambios verificados por contribución y la diferencia de rendimiento de S08-R01 constan en `docs/qa/ARCH-REALIGNMENT-S05-G001-LOCAL/QA.md` del host.

CR-CA-029 (S05 host): Shadow Manager y AO pasan a la ruta nativa en fuente; QA WebGL2, compatibilidad de materiales, regresión GPU, paridad y todas las obligaciones restantes de S07–S09 pendientes de acreditación. S09 sigue abierto. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-CR-CA-029/QA.md` del host. No se traslada alcance.

Continuación S05 host (CR-CA-027/028/029): se unifica la proyección y filtrado de sombras de emisores propios, prestados y de captura; se preserva la entrada autoral y de gameplay. QA de equivalencia gráfica, rendimiento y obligaciones restantes no acreditados. S09 continúa abierto. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-SHADOW-AUTHORITY/QA.md` del host.

## Estado vigente por CR-CA-030-S05-S09-EXCEPTIONAL-CLOSURE

S09 cerrado excepcionalmente por ratificación del titular; los párrafos previos describen estados históricos. S10 no autorizado, ampliaciones suspendidas. Ver `docs/architecture/CR-CA-030-S05-S09-EXCEPTIONAL-CLOSURE.md` y `docs/qa/ARCH-REALIGNMENT-S05-G001-CLOSURE/QA.md` del host. No se trasladan obligaciones.
