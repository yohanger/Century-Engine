# CENTURY-RADIANCE-S00-G001-CORR-001-FOUNDATION-INTEGRITY-AND-CROSS-PLATFORM-QA

**Authority:** CR-CA-017; authorization ratified by the holder.  
**Parent:** S00-G001, implemented by Codex; approval pending.  
**Input:** commit `57e4a2b2b0d8138093cbed4b5ef2f6d274b11d74`, uploaded `century-radiance.zip`.  
**State:** CORRECTION IMPLEMENTED · PARTIAL INDEPENDENT QA · APPROVAL/CLOSURE PENDING.

## Objective and requirements

| ID | Mechanism and evidence | Status |
|---|---|---|
| R01 | Shared source inventory; generator and verifier agree; SHA-256 and file set | Implemented; manifest QA |
| R02 | Explicit exclusion of generated outputs, caches, dependencies; original manifest archived | Implemented |
| R03 | Chromium-family discovery via environment/PATH/common Windows paths; platform-specific cleanup | Implemented; Windows execution not verified; Linux runner started, graphical report blocked |
| R04 | Preserve READ and DRAW framebuffer bindings independently | Node regression PASS; browser pending |
| R05 | Preserve texture unit/binding and unpack buffer; release only owned targets on failure | Node regression PASS; browser pending |
| R06 | Failed channel becomes terminal; reject pending, clear timers/listeners, terminate; new request can create fresh Worker; no replay of transferred buffers | Node PASS |
| R07 | TypeScript AST and module resolution, restrict relative imports to src and allow node:worker_threads only in Node worker entry | Node fixture and analyzer PASS with system compiler |
| R08 | Preserve Codex report; count original ten success-path browser checks, now twelve; distinguish reported vs independently executed | Reconciled |
| R09 | Six-sheet Generation II ledger, previous generation unchanged | Delivered separately and in source ledger |
| R10 | Preserve original five Node tests and existing browser assertions | 17 Node tests PASS with alternative toolchain |
| R11 | Lockfile unchanged; declared dependency and license metadata audit; exact install and current vulnerability assessment blocked | Partial |
| R12 | Public API imports and core declaration compilation with local compiler | Partial: pinned compiler and complete browser project pending |

## Restrictions

No S01, lighting algorithms, Century Engine integration, physical rename to Century Runtime, repository writes, monorepo reorganization, new active dependencies or Generation I modifications. The old contracts and reports remain preserved. No performance or GPU-physical claim.

## Acceptance

Run `npm ci`, `npm run verify:manifest`, and `npm run qa` in the independent module with the pinned dependency graph. `npm run qa:webgl` must produce the twelve browser assertions in the success path. Validate Windows and Linux on actual supported environments; GPU physical validation and user approval remain separate. See `docs/qa/S00-G001-CORR-001-QA.md`. S01 remains not authorized.
