# CENTURY-RADIANCE-S03-G001-LIGHTMASS-AND-PRECOMPUTED-LIGHT-TRANSPORT

Authority: CR-CA-017; holder authorization ratified 2026-11-27. Input: verified S02 SOURCE_BASELINE; 108/108 manifest entries. S02 approved and closed with QA limitations preserved. Version 0.0.4-s03. State: source implemented; independent CPU QA PASS with alternate compiler; full browser build and local QA pending.

| Requirement | Implementation / evidence |
|---|---|
| R01 | LightmassController, explicit build/lifecycle |
| R02 | StaticSceneSnapshot and transfer ownership |
| R03 | Existing BLAS packets, SceneRegistry raycast, static TLAS in Worker; existing LightRegistry |
| R04 | Mobility filtering, independent revisions |
| R05 | Importance AABB centroid weighting; no scene clipping |
| R06 | Area-weighted seeded triangle/barycentric sampling |
| R07 | World normals, direct and visibility reuse |
| R08 | Cosine-weighted Monte Carlo diffuse irradiance |
| R09 | Iterative multibounce path, no branching |
| R10 | Bounded diffuse reflectance, emission, HDR |
| R11 | Existing typed Worker command, transferables |
| R12 | Progress, cancellation, timeout and work limits |
| R13 | Direct, indirect and emission separately in result |
| R14 | Atomic publication; revisions, result validation, stale rejection |
| R15 | Four presets, explicit configurable work budgets |
| R16 | Existing Playground: controls, volume and diagnostic points; browser pending |
| R17 | Diagnostics, result JSON and actual Worker benchmark; export UI pending |
| R18 | 47 prior tests preserved; 14 added, 61/61 PASS |
| R19 | Gate, architecture, QA, six-sheet ledger, S02 closure |

See `docs/architecture/Lightmass.md` for detailed boundaries/decisions and `docs/qa/S03-G001-QA.md` for limitations and acceptance. No S04 lightmap atlas/UV, SH, sky, reflection, GPU transport, engine integration, new dependency or repository writes. No Unreal source incorporated. S04 not authorized.
