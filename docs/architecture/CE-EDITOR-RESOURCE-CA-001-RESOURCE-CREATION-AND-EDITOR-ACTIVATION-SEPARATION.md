# CE-EDITOR-RESOURCE-CA-001 — Resource Creation and Editor Activation Separation

Ratificado el 30/11/2026. Gate: `CENTURY-EDITOR-UX-S03-G001-CORR-008-RESOURCE-CREATION-AND-EDITOR-ACTIVATION-SEPARATION`.

1. Separar universalmente la creación de recursos de la apertura de sus editores.
2. Crear, registrar y seleccionar el recurso en Project sin abrir automáticamente ventanas ni cambiar de workspace.
3. Mantener el Inspector contextual mediante selección simple.
4. Abrir los editores exclusivamente mediante doble clic o una acción explícita de apertura.
5. Conservar los diálogos necesarios para configurar y confirmar la creación.
6. Aplicar esta política a Project, menús, comandos e inspectores.
7. Sustituir las disposiciones históricas incompatibles que exijan apertura automática tras la creación.
8. Preservar persistencia, referencias, Undo/Redo y asignación de recursos.
9. Reutilizar los mecanismos existentes de creación, selección y apertura.
10. Mantener las garantías de ventanas nativas establecidas en CORR-007.
11. Verificar que crear un recurso no abra ventanas ni transfiera involuntariamente el foco a otro editor.
12. Incorporar esta política a los futuros tipos de recursos.

CORR-007 aprobado con verificaciones manuales pendientes conservadas; QA local: compilación PASS, Node 70/70, ventanas Electron 46/46, docking Electron 23/23; perfil integral BLOCKED por cobertura manual y costes. No equivale a cierre técnico integral. Materiales y Shader Graph quedan condicionados a completar CORR-008.

Listo. CENTURY-EDITOR-UX-S03-G001-CORR-008-RESOURCE-CREATION-AND-EDITOR-ACTIVATION-SEPARATION autoriza comenzar
