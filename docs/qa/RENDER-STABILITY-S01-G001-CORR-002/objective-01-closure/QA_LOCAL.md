# Evidencia local — objetivo 01
Fecha local de recepción: 30/11/2026.
Fuente: registros de terminal enviados por el usuario en la conversación. Los siguientes extractos no constituyen una nueva ejecución en el entorno de auditoría.

## Preparación y pruebas Node (extracto literal)
```
[Three.js] 0.186.1: propiedad de recursos gráficos verificada; 0 archivos actualizados
1..18
# tests 18
# suites 0
# pass 18
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 686.809
```
Suite: three-context-ownership-patch. Incluye paquete npm instalado, migración, idempotencia, geometrías, texturas, profundidad, addons y controles simulados.

## SwiftShader (extractos literales)
```
set "LF_RADIANCE_HOST_GPU=swiftshader"
npm run test:suite -- three-context-ownership-electron
[QA] PASS — initial GL clean
[QA] PASS — initial textures and targets GL clean
[QA] PASS — independent context owns shared geometry
[QA] PASS — context loss extension available
[QA] PASS — real context lost
[QA] PASS — real context restored
[QA] PASS — restored draw GL clean
[QA] PASS — restored textures and targets GL clean
[QA] PASS — second real context loss
[QA] PASS — second real context restored
[QA] PASS — second restored draw GL clean
[QA] PASS — second restored textures and targets GL clean
[QA] PASS — shared context remains resident after other context restored
[QA] PASS — detached geometry disposal GL clean
[QA] PASS — detached textures and targets disposal GL clean
[QA] PASS — retained geometry disposal GL clean
[QA] PASS — shared context releases its own geometry
[QA] PASS — retained textures and targets disposal GL clean
[QA] PASS — shared context releases its own textures
[QA] PASS — renderer cleanup GL clean
[QA] PASS — no stale GPU deletion
Electron WebGL: activo; verificaciones: 21
Renderizador acreditado: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) Three.js: 186
✔ Three.js libera geometrías, texturas y Render Targets sin operar sobre generaciones GPU obsoletas (50420.6124ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 50435.7104
```
El registro también incluye Electron Security Warning (Insecure Content-Security-Policy). Se conserva la obligación de investigación de CSP. No se declara cero advertencias globales.
