# CR-CA-025 — Viewport, Renderer and Play World Isolation

Ratificado el 29/11/2026. Gate S04-G001 autorizado expresamente. Autoridad superior: disposiciones ratificadas de CR-CA-021–024, conservadas salvo la retirada definitiva de WebGPU activo. S03 aprobado y cierre documental autorizado; resultados pendientes permanecen pendientes.

1. Unreal Engine 4.1 referencia técnica, arquitectónica y editorial obligatoria.
2. Adoptar aislamiento PIE adaptado al motor: EditorWorld autoría; PlayWorld ejecución temporal.
3. No persistir modificaciones de gameplay sobre autoría, historial, autoguardado, configuraciones y recursos.
4. Restaurar contexto al detener, cancelar o fallar; reutilizar SceneGraph, EditorPlaySession, GameMode y PlayerController.
5. Compartir recursos inmutables y aislar estados mutables sin duplicaciones GPU innecesarias.
6. Viewport y Renderer módulos con contratos; Renderer autoridad de ejecución gráfica Three.js/WebGL2.
7. Show Flags editoriales independientes; permitir previsualizar postprocesamiento sin modificar datos persistidos.
8. Paridad Play/Runtime y herramientas editoriales centralizadas; retirar duplicados de Ajustes de Render.
9. Eliminar WebGPU activo y dependencias exclusivas; fuentes históricas preservadas en baselines anteriores.
10. Radiance futura autoridad óptica exclusiva; conservar temporalmente los efectos de gameplay y los independientes sin equivalente; no modificar ni integrar Radiance hasta S05.
11. Reorganización directamente afectada previa auditoría; preservar autoridades S01–S03. SOLID, SSoT, extend before duplicate.
12. Único Gate integral con pruebas de aislamiento, persistencia, transiciones, restauración, recursos, compilación, rendimiento y QA funcional. No trasladar obligaciones sin autorización.

## Consolidación ratificada — REV5, 29/11/2026
Se mantienen R01–R08. Se separan LOD y Mesh Clusters en módulos con autoridad y contrato propios; Scene coordina su ciclo de vida y la asignación de geometría, reutilizando la simplificación, el worker y los recursos existentes. TriangHor conserva su identidad. La futura geometría virtualizada queda excluida. Los recursos administrados y expuestos por el motor pertenecen a su contexto; los recursos de scripting fuera del árbol requieren registro explícito. No se exige un sandbox de JavaScript ni independencia absoluta entre módulos. La consolidación de fuente no equivale a QA real ni aprobación. No se trasladan obligaciones a S05.
