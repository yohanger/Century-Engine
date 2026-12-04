# Recuperación y plan de integración

G-15 View Modes: cierre excepcional ratificado; obligaciones residuales conservadas. G-16 AnimationTree autorizado.
Baseline oficial 7170 archivos, local 7372 archivos, 215 altas, 40 modificaciones, 13 ausencias (Ledgers), CRC y SHA por archivo verificados. El local es fuente complementaria, no autoridad. Respaldo de las 255 diferencias y registro de ausencias, sin borrado. Runner Century y vendor TriangHor permanecen. 

Referencias: Godot 4.5, https://docs.godotengine.org/en/4.5/tutorials/animation/animation_tree.html; https://github.com/godotengine/godot/blob/4.5-stable/scene/animation/animation_tree.h (MIT, encabezado consultado). Adaptación propia JS/Three, no copia de C++.

Recuperar únicamente cinco componentes de AnimationTree y su prueba, integración del registro, Inspector y guardas Node no espacial; reconciliar tipos generados, fuentes de reproducción, parámetros, Events y ciclo de vida. Los archivos mixtos se integran por responsabilidad, no por sustitución indiscriminada. Prohibido sustituir runner Century o importar fuentes independientes TriangHor.

Precedencia: poses de modelo embebidas se separan de canales de nodo externo; AnimationTree toma poses de su modelRoot solo mientras activo; reproducción directa conflictiva se rechaza o se libera al adquirir autoridad. No declarar paridad Godot total sin QA. Parámetros por ID estable; nombres de presentación; estado de ejecución por instancia. Gráfico Event: mapa de partes de la instancia visual y descubrimiento de capacidades, no ejecución de scripts ajenos. Sin propiedades específicas en el formato Prefab.

Plan QA: ejecutar pruebas recuperadas antes de ampliar; pruebas de evaluación, poses reales, aislamiento, comandos, handles, persistencia, regresiones y compilación. QA gráfico y runtime exportado pendientes hasta ejecución efectiva. Siguiente consolidación Queue.
