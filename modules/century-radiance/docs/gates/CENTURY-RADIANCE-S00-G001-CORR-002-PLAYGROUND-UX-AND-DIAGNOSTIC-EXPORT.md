# CENTURY-RADIANCE-S00-G001-CORR-002-PLAYGROUND-UX-AND-DIAGNOSTIC-EXPORT

**Authority:** CR-CA-017; literal authorization ratified.  
**Input:** CORR-001 SOURCE_BASELINE, SHA-256 `8e7400022e5c1b0128104bf5cc179af7aa310b2915c4d916f94ccd6a78dc4606`.  
**State:** IMPLEMENTED · PARTIAL QA · APPROVAL/CLOSURE PENDING.

## Objective and scope

Provide a compact technical validation interface without modifying the Radiance core, scene lighting, Worker protocol, consumer contracts or dependencies. Keep one extensible Playground. Preserve the independent browser QA entry.

| Requirement | Implementation | Evidence |
|---|---|---|
| UX01 Root access | HTML root forwards to existing Playground; Vite includes root, Playground and browser QA entries | Node structural regression; actual Vite routing pending |
| UX02 Workspace | Toolbar, outliner, viewport, diagnostics, output and status bar in CSS grid; narrow-screen stacked layout | Source implemented; visual QA pending |
| UX03 Scene actions | Existing door, Worker and reset; camera restore; outliner selects actual scene objects and highlights mesh/door bounds | Manual QA pending |
| UX04 Copy diagnostic | Serialize full current report; clipboard API plus document fallback; visible failure feedback | Node mocked clipboard regression; actual browser pending |
| UX05 Export JSON | Download complete versioned report, timestamp, current module state, scene state, metrics and bounded operation log | Serialization test; actual download pending |
| UX06 Performance | Observed RAF/FPS, CPU render invocation, Three.js draw/triangle/resource counts; GPU time and byte memory explicitly null | Deterministic Node regression; physical measurements pending |
| UX07 Output | Timestamped operations/errors, copy and clear, 200-entry bound | Node log regression; visual and clipboard pending |
| UX08 Preserve foundation | No changes to src/, package.json, lockfile or existing tests; no S01 | Hash comparison, 22 Node tests PASS (alternate compiler) |

## Limits and acceptance

The scene remains Three.js PBR, not Radiance GI. No synthetic GPU metrics, new lighting algorithms, editor integration, new dependencies or repository writes. The UI uses HTML/CSS/TypeScript only. UI design is compact and functional, not a new general-purpose editor. No new build actions are exposed because S00 has no lighting build implementation.

Run the exact local QA and manual checklist in `docs/qa/S00-G001-CORR-002-QA.md`. CORR-001 and S00 approval/closure are still pending. S01 remains unauthorized.
