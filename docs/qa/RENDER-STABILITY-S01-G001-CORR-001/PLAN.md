# Plan de intervención ratificado

Baseline S01 verificado por SHA-256; cambios locales posteriores no adjuntados. QA previo: compilación Editor/Runtime PASS; Node bloqueado por dist ausente; SwiftShader FAIL tras recuperación, con errores de propiedad GPU. El vendor queda inalterado conforme a CR-CA-030.

1. R03–R04: desacoplar dibujo del fondo de la validez espacial y conservar el fondo configurado durante actualización de horneados, sin aplicar reflexión obsoleta.
2. R05–R10: SkyMap consume exclusivamente Material; proyección de imagen LDR en el material; conservar configuración Cube opcional; validar formato y dimensiones. Retirar ruta de asignación directa, conservar datos previos en histórico, sin migración implícita.
3. R01–R02/R11: investigar propiedad de recursos GPU y resolución del fondo; no modificar contratos de Radiance sin Amendment.
4. R12–R14: preparar dist mediante build del vendor, mantener aserciones y descomponer condición de sombras. Ejecutar regresión Node, compilación y GPU cuando disponibles. Documentar pendientes sin cierre.
