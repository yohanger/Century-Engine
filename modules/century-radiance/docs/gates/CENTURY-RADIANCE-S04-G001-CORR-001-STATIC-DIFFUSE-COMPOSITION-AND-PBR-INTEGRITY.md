# CENTURY-RADIANCE-S04-G001-CORR-001-STATIC-DIFFUSE-COMPOSITION-AND-PBR-INTEGRITY

**Authority:** CR-CA-017 and holder ratification. **Input:** S04 SOURCE_BASELINE SHA-256 `8b1417e1dce8944bcdbb370cf15c3dafe9684a6898e582c7c01cd886a3dc0f11`; 148/148 manifest, external three hashes, UE reference verified. **Status:** SOURCE IMPLEMENTED · QA PARTIAL · GATE OPEN. S04 partial delivery approved; no approval of this correction or closure claimed. Unpublished local changes not accessible.

| Requirement | Evidence / status |
|---|---|
| R01 Static direct atlas | Source: separate RGBA16F direct sampler on valid mapped surfaces |
| R02 Suppress duplicate diffuse | Source: per-kind sorted native indices; guarded save/restore of directDiffuse; helper tests PASS |
| R03 Specular | Source: native RE_Direct preserved; actual metal pixel comparison pending |
| R04 Dynamic lights | Source: unmasked native evaluation; mixed light pixel fixture pending |
| R05 Fallback | Source: stale atlas unbind; unsupported plan retains indirect-only/native direct; shader/binding preflight failure restores native material; browser pending |
| R06 Per instance | Existing atlas and temporary bindings; movable untouched; browser pending |
| R07 Pinned Three.js 0.186.1 | Reference r186 source inspected; exact installed package typecheck/build blocked |
| R08 Pixel comparisons | 12 new browser assertions prepared; NOT RUN |
| R09 Resources/context | Both textures disposed/rebound on generation, actual context fixture prepared; NOT RUN |
| R10 Benchmark OFF/ON | ON now hybrid; phase composition recorded; previous history retained; actual benchmark pending |
| R11 Regression | 75/75 Node PASS: 72 preserved + 3 new; alternate TS |
| R12 Documentation/Ledger | Updated, original approval/evidence preserved |

No core transport/registry changes, no new dependencies, no changes to Century Engine, Generation I or GitHub. No S05 authorization. See docs/architecture/StaticDiffuseComposition.md and docs/qa/S04-G001-CORR-001-QA.md. Exact shader compilation and pixels remain acceptance blockers; non-directional baked irradiance cannot reproduce per-light angular Fresnel exactly. This is not a general custom-material/XR/LOD adapter.
