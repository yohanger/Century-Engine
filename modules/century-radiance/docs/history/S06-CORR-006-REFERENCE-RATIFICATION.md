# Ratificación de referencia operativa y evidencia histórica

28 de noviembre de 2026. El titular confirmó que `UnrealEngine-4.1(3).zip` corresponde a la misma referencia técnica y ratificó su aceptación explícita para CORR-006 conforme a CR-CA-017.

- SHA-256 histórico: `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`.
- SHA-256 de archivo operativo adjunto: `ea52ca166d2dfa57a6be26fa106256520296463d177cfd3912f89f9d69c00bae`.
- La identidad binaria con el ZIP histórico NO está acreditada. No se reescribe el contrato original ni su evidencia histórica. Se mantiene la referencia privada de solo lectura sin copiar, traducir ni incorporar código, shaders o activos propietarios.

Referencias consultadas en el ZIP operativo: `Engine/Source/Runtime/Renderer/Private/ReflectionEnvironment.cpp` (gestión de recursos de cubemap y parámetros de composición), `ReflectionEnvironmentCapture.cpp` (filtrado, asignación y actualización explícita de capturas) y `IndirectLightingCache.cpp` como frontera conceptual de datos precalculados. La separación de almacenamiento y consumo continúa siendo autoridad arquitectónica; no se presupone equivalencia WebGL/D3D ni se infiere que una implementación Three.js concreta sea correcta por analogía.
