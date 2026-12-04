# CENTURY-RADIANCE-S04-G001-LIGHTMAP-BAKING-PUBLICATION-AND-PBR-CONSUMPTION

Authority CR-CA-017 and holder ratification. S03 approved and closed preserving pending verification. Input S03 SHA-256 `4742a7dfb36576fce38c0731acb7eae6e87187285335a6b42063cbae65218b08`; 127/127 source entries verified, external hashes and UE reference match. No unpublished local changes inspected. Status **PARTIAL IMPLEMENTATION · QA PARTIAL · GATE OPEN**. No approval or closure claimed.

| Requirement | State / evidence |
|---|---|
| R01 Registry | Implemented; Node PASS |
| R02 UV validation | Implemented per chart; Node PASS |
| R03 UV generation | Implemented deterministic triangle fallback; Node PASS |
| R04 Atlas/padding | Single atlas, separate chart tiles; Node PASS |
| R05 UV raster | Explicit barycentric targets; Node PASS |
| R06 Texel irradiance | Existing Lightmass Worker; analytic and chromatic Node PASS |
| R07 Direct/indirect separation | Separate HDR arrays; Node PASS |
| R08 HDR textures | RGBA16F native adapter source; browser pending |
| R09 Dilation | Chart-confined; Node PASS; visual seams pending |
| R10 Density | Configurable edge per triangle; no adaptive world-space density |
| R11 Worker | Reuses existing real Worker and cooperative batches; host plan/assembly synchronous |
| R12 Cancel/work limits | Node PASS; browser pending |
| R13 Atomic publication | Node PASS for stale/cancelled results |
| R14 Three PBR | Partial: indirect native lightMap source; direct HDR debug only; execution pending |
| R15 No double energy | Conservative indirect-only hybrid; selective baked Static diffuse replacement NOT IMPLEMENTED |
| R16 Original materials/UV | Temporary consumer clones/free UV channel; browser pending |
| R17 Resources/context | Source lifecycle; browser pending |
| R18 Inspector | Source; browser pending |
| R19 Import/export | Validated import core Node PASS; actual browser/reload pending |
| R20 Benchmark retention | Node regression PASS; existing scheduler extended |
| R21 Benchmarks | CPU executed; GPU and fixed-view browser OFF/ON pending |
| R22 Regression | 72/72 Node PASS (61 prior + 11 new) |
| R23 Documentation/Ledger | S03 closure recorded, S04 open |

Scope exclusions unchanged: no S05, Sky Light, reflection, engine integration, repo writes, new dependencies or UE proprietary code. Root package metadata 0.0.5-s04; dependency graph unchanged. Remaining acceptance: exact pinned dependencies, native static diffuse replacement while preserving dynamic lights/specular/shadows and valid coverage/fallback, visual/pixel QA, actual runtime benchmark. Do not advance S05 merely because CPU tests pass. See `docs/architecture/Lightmaps.md` and `docs/qa/S04-G001-QA.md`.
