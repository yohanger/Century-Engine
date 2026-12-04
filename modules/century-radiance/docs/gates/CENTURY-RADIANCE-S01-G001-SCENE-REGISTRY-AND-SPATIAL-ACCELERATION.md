# CENTURY-RADIANCE-S01-G001-SCENE-REGISTRY-AND-SPATIAL-ACCELERATION

**Authorization:** RATIFIED 2026-11-27. **Authority:** CR-CA-017 and holder S01 authorization. **Input:** S00-G001-CORR-002 SOURCE_BASELINE SHA-256 `948e7a600cab6929f917473b5f53e4fa45e4291112f86d261ce6dae270e87d7f`. S00 approved and closed with pending verifications preserved in `docs/history/S00-CLOSURE.md`. **State:** IMPLEMENTED · PARTIAL QA · APPROVAL AND CLOSURE PENDING.

## Scope and acceptance

| Requirement | Implementation | Evidence / limit |
|---|---|---|
| R01 Scene Registry | Independent SceneRegistry owned by CenturyRadiance | Node lifetime and query tests |
| R02 Geometry Registry | ID-based reuse, indexed triangles and defensive copies | Node shared BLAS test |
| R03 Material Registry | Validated optical descriptors, explicit reference ownership | Node material/references tests |
| R04 Primitive Registry | IDs, world transforms and geometry/material references | Node instances tests |
| R05 Mobility | Static, Stationary, Movable; staticRevision | Node movable refit and static invalidation tests |
| R06 AABB and transforms | Finite affine matrices, world bounds, local ray transforms | Node negative/nonuniform scale, independent intersection reference |
| R07 BLAS | Median tree per geometry, Worker construction | Node synchronous/Worker binary parity |
| R08 TLAS | Lazy topology builds; incremental leaf-to-root refit | Node 128 primitives, benchmark 100–10,000 |
| R09 Spatial queries | Nearest triangle ray and conservative AABB overlap | 400 reference rays; 100 volume comparisons |
| R10 Chunks/microchunks | Explicit sparse query, occupied child octants, bounded LRU | Node region tests; visual pending |
| R11 Worker | Reuse protocol with binary packets, cancellation and safe publication | Real Node Worker tests; browser pending |
| R12 Revisions | Scene/static revision; affected region invalidation | Node regression tests |
| R13 Visualizers | Actual consumer data in seven debug modes | Source/syntax PASS; browser pending |
| R14 Diagnostics | Spatial metrics + ray/region state in existing JSON copy/export | Source/syntax PASS; browser pending |
| R15 Benchmarks | CPU build, update and ray scaling | Recorded synthetic benchmark; target hardware pending |
| R16 Docs, QA, ledger | Architecture contract, evidence, source manifest, six-sheet ledger | Delivery verification |

No integration into Century Engine, no lighting, no lightmaps, no reflections, no shadows owned by Radiance, no new dependencies, no Git operations. Next Sprint S02 is not authorized. Original dependency graph preserved; package metadata advanced to 0.0.2-s01. Actual local unsubmitted modifications inaccessible. See `docs/architecture/SceneAndSpatial.md` for known limits and `docs/qa/S01-G001-QA.md` for runners and evidence.
