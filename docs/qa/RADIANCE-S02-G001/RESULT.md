# Radiance S02-G001 — continuidad
Gate abierto; QA ejecutado PASS, cobertura contractual BLOCKED. 181 Node, 3 pruebas Electron, 118 comprobaciones gráficas, 9/9 tareas. Ver summary.json del perfil final: 2026-12-02T18-42-51-309Z-8096e071. Sin diferencias en fuentes durante ejecución. Se preservan intentos anteriores, fallos y TIMEOUT históricos.

## Correcciones
Radiance usa identificadores de escena, orden determinista y plan efectivo de sombras en identidad persistente y de sesión. El contexto WebGL no invalida recursos por diferencias de capacidad que no cambien el plan. El consumidor aporta SHA-256 real de texturas nativas decodificadas, caché por identidad y revisión; fuentes no soportadas se rechazan. Se separa restauración de visibilidad y capturas; se mantiene integridad y liberación efectiva. SkyMap transmite orientación mundial y Sky Light referencia su orientación explícita; no se impone asociación ni luz ambiental por cielo visual. Se espera la carga real de texturas antes de construir/restaurar.

Huella interna de dependencias v3, no cambia el formato de autoría: las capturas derivadas anteriores pueden requerir reconstrucción explícita con Build Reflection Captures o Build All. No se migran ni eliminan recursos de autoría. Versión vendor conservada; sin dependencias nuevas.

## Evidencia y límites
Compatibility SwiftShader; recorte real de 1024 píxeles, diferencia aislada máxima 255; reimportación válida reproduce los píxeles del mismo Runtime. Diferencia absoluta media Editor/Runtime 36.32/255 y máxima 216, no se acredita equivalencia visual total. Caso inicial Forward+ negro no aislado; no se declara corregido. La prueba gráfica extensa anterior TIMEOUT ahora pasa 74 checks. Bibliotecas originales vendorizadas: 105 pruebas Node y 30 checks de entorno; no equivalente a proyecto independiente posterior. The Room adjunto es anterior y carece de nodos ambientales/capturas reportados. Cobertura individual de Box, Shader Graph, tipos de geometrías, presets representativos y demás dependencias aún no exhaustiva. Se mantiene presupuesto total Lightmass. GPU física, rendimiento de hardware y Runtime autónomo no verificados. CSP, Node experimental y mensajes GPU de ReadPixels conservados.

Microbenchmark: 10000 registros con serialización, mediana anterior 74.582 ms, posterior 74.424 ms; identidad estable antes False y después True. No acredita optimización, FPS ni coste completo de la huella; ordenar dependencias añade trabajo.

Conservar AnimationTree CA-003, RAD-R01–13, R01–R30 y el resto de obligaciones. Las correcciones visuales y consolidación general permanecen Queue.
