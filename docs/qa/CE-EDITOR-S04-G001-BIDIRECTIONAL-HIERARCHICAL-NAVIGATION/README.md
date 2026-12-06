# Aplicación y verificación

Descomprimir el CHANGE ZIP sobre la raíz de Century Engine, sustituyendo los archivos homónimos. No contiene parche Git ni builds. Se conserva íntegra la estructura del repositorio local. Las huellas previas de `inventory.json` corresponden a los archivos de autoría y QA suministrados; verificar cambios locales adicionales antes de sobrescribir.

```sh
npm run test:suite -- editor-s04 --list
npm run test:suite -- editor-s04
```

Prueba manual: seleccionar un nodo de una rama con varios hermanos; pulsar Shift+Esc hasta la raíz de ese árbol, luego Shift+Alt+Esc para regresar por la misma rama. Probar también desde la Jerarquía y los límites. Escape simple conserva su función. Si el sistema operativo intercepta la combinación, registrar el diagnóstico antes de cambiar el atajo.

La ejecución dirigida local de implementación obtuvo 111 PASS. El perfil completo, las pruebas con Three.js instalado, Electron y la compilación deben verificarse en el repositorio de Windows. No presentar los bloqueos del entorno como defectos funcionales ni como PASS. La fixture Electron exige eventos nativos y los componentes reales. No se requiere una build previa independiente: el perfil incluye la compilación de Editor y Runtime al final.

El SOURCE_BASELINE parcial se documenta por inventario con SHA-256 de 1,754 archivos, no se duplica el motor en el CHANGE ZIP. `qa-dependency.json` documenta la fuente adicional inalterada recuperada para repetir S03. No se incluye esta dependencia en el CHANGE ZIP.
