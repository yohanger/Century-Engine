# CORR-004 — evidencia parcial
Entrada: 5413 archivos, SHA-256 95f8207b015d6ee322546205b7cfc3a8c3fc916c02b0139a85c13312164a55bd.
Autorización literal recibida; declaración completa conservada en docs/architecture. Registro documental formal incorporado después de la intervención inicial de código: desviación del orden documental, no ratificación retroactiva de cambios fuera de alcance.

## Alcance observado
- Configuración de muestreo común para mapas de materiales, carreteras y preview; Default/Normal, color lineal para datos, wrap, filter, mipmaps, anisotropía. Persistencia y reconciliación de historial. No acredita Sprite/Single Channel, alpha, max size, compression, formato ni todos los consumidores. Cube sigue dependiendo de environmentMapping.
- Inspector de material y slots: componente compartido y miniatura CSS aproximada; no equivale a render real del material. Falta validar visualmente y comprobar todos los consumidores.
- Graph: preserva cambios locales; corrige gestos sobre nodos, cancelación y sustitución de cables al confirmar. Pruebas estáticas de firmas actualizadas; QA real de interacciones pendiente. No se incluye el script externo de Codex no presente en el ZIP.
- Fixture de Asset Inspector: exige identidad, material existente, selección y ausencia de mapa después de Undo; cinco nuevas comprobaciones de importación, Undo/Redo y Revert, aún sin ejecutar. Runner unificado: presupuesto externo alineado con fases existentes. Advertencia filesystem.js: importación estática en lugar de dinámica; compilación pendiente.
- Sky: environment-texture.js limita size a 64; environment-session.js entrega mapCube a createBackground. Separar representación visual y datos lumínicos requiere reconciliar contrato ambiental; sin cambio de proveedor ni vendor.
- Physics Material: pendiente de ratificación de Amendment propuesto y de implementación.

## QA
121/121 Node con --experimental-strip-types (9 archivos de pruebas, incluye estáticas). npm ci offline bloqueado ENOTCACHED zip-stream@4.1.1; build intentado, vite no disponible. Electron/WebGL2 no ejecutado. QA local, fidelidad visual, paridad, rendimiento y ciclo de vida no acreditados. Gate abierto, sin aprobación ni cierre. No se trasladan obligaciones pendientes.
