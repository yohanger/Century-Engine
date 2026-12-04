// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Comprueba si el proceso principal de Electron llega a ejecutar el punto de entrada de la prueba.
const { app } = require('electron');
process.stdout.write(JSON.stringify(process.argv.slice(2))+'\n', () => app.exit(0));
