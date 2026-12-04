# CORR-001 change manifest

Baseline: uploaded `century-radiance.zip`, source files match the original manifest and commit `57e4a2b2b0d8138093cbed4b5ef2f6d274b11d74` manifest blob. Original S00 manifest and status archived under `docs/history/`.

CHANGE contains only files added or modified relative to that uploaded baseline, with package-relative paths. Apply to the existing `vendor/century-radiance/` root, not Century Engine root. SOURCE_BASELINE contains the complete independent module. Neither archive contains `node_modules`, `dist`, `build`, caches or Unreal Engine code. No source files removed. No changes to Century Engine or GitHub.

Scope: foundation GPU state isolation, Worker failure and recovery, manifest integrity, AST boundary check, portable browser runner, regression tests, documentation and six-sheet ledger. All earlier test cases preserved. Exact dependency graph unchanged. Independent QA partial; see `docs/qa/S00-G001-CORR-001-QA.md`. Approval and closure pending. S01 not authorized.

## CORR-002

Continuación sobre el SOURCE_BASELINE CORR-001 verificado. Se modifica únicamente el consumidor de validación, su punto de entrada, pruebas nuevas y trazabilidad documental. Se preservan núcleo, dependencias, lockfile, pruebas anteriores e históricos. Véase el Gate y su informe QA.
