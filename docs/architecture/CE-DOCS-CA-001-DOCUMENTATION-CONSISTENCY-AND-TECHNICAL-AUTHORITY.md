# CE-DOCS-CA-001 — Autoridad y consistencia documental

Ratificación: 03/12/2026. Gate `CENTURY-DOCUMENTATION-API-S01-G001-CONT-INTEGRAL-DOCUMENTATION-AND-ENGINEERING-BIBLE-REALIGNMENT`. La declaración íntegra de 236 disposiciones se conserva en `docs/qa/DOCUMENTATION-REALIGNMENT/RATIFICATION.txt`. Continúa el Gate documental S01-G001 existente; no abre un Sprint nuevo.

- Contratos y Amendments establecen obligaciones; Gates delimitan intervenciones; documentación describe; código acredita implementación; QA acredita ejecución. Aprobación y cierre son independientes.
- Autoridades: Biblia de ingeniería en `docs/biblia/`; manual público en `docs/web-src/`; API y comandos derivados de declaraciones y registros por `gen-docs.mjs`; portal e inventarios por `gen-docs-web.mjs` y `gen-engineering-bible.mjs`; PDF desde el portal por `export-engineering-bible.py`.
- No alterar producción, API, formatos de proyecto, dependencias de runtime ni autoridades anteriores. Defectos productivos se registran, no se corrigen aquí.
- Conservar edición anterior, evidencias y Ledger. Las huellas de documentación son independientes de la huella del ZIP. El carácter parcial de la fuente y los resultados no verificados deben quedar visibles.
- CONT-003 de AnimationTree aprobado por el usuario en conversación; no cerrado. Su QA funcional, compilación, visual y rendimiento permanecen pendientes según evidencia de entrada.
