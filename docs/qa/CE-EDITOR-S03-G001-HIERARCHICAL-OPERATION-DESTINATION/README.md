# CHANGE S03

Descomprimir sobre la raíz de Century Engine (rama actualizada con S02). Los archivos de `apps/` y `scripts/` son archivos completos; no aplicar `git apply`. Conservar una copia de modificaciones locales: comparar `before_sha256` en `inventory.json` antes de sobrescribir. No reemplazar carpetas completas con borrado. Este ZIP no contiene el motor completo ni un parche diferencial.

```sh
npm run test:suite -- editor-s03 --list
npm run test:suite -- editor-s03
```

Para QA aislada de colocación: `npm run test:suite -- camera-aligned-placement`. Para la prueba funcional, usar el perfil local con checkout completo y dependencias instaladas. Consultar opciones `--only` del runner. No confundir los casos de fixtures aisladas con QA funcional; el perfil no se ejecutó por falta de fuentes del host. Consultar `summary.json`, logs y Ledger. Los nueve FAIL se conservan, no se silencian ni se acreditan como aprobados. No se ha probado el Runtime exportado, no se ha cerrado el Sprint.
