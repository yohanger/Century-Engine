# CE-EDITOR-CA-001 — Node-relative lateral placement

**Estado:** ratificado por el usuario. **Implementación:** candidata; QA funcional pendiente.

Autoridad: [CE-EDITOR-S03-G001-HIERARCHICAL-OPERATION-DESTINATION_CONTRACT.md](CE-EDITOR-S03-G001-HIERARCHICAL-OPERATION-DESTINATION_CONTRACT.md), disposiciones 7–13, 14–63.

Sustituye las disposiciones espaciales incompatibles de `CENTURY-EDITOR-PLACEMENT-S01-G001-CAMERA-ALIGNED-DUPLICATION-AND-PASTE_CONTRACT`. El desplazamiento se calcula respecto de los nodos, no del origen ni de la dirección frontal de la cámara. La cámara aporta la dirección lateral derecha proyectada X/Z; los límites proyectados de las cajas envolventes mundiales determinan la separación de 0.10 m, con respaldo de 2 m si no existen límites válidos. Sin búsqueda de obstáculos ni Snap. Se conserva la validación de jerarquía, física, recursos y Signals del contrato precedente. La selección activa determina el padre; sin selección, pegar en raíz usa la referencia capturada. Las bases no representables se rechazan. Los tests previos que afirmaban posición delante de cámara, padre original o desplazamiento universal fijo quedan sustituidos exclusivamente en esas expectativas.
