# Assignment #06 — Agentic code review log

**Reviewer:** Claude (Anthropic, model Claude Opus 5.5), used through the Claude app, 30 Nov 2026.
**Mode:** read-only review first. The assistant was told not to change code until each finding had been verified and the fix approved.
**Target:** `assignment-06` branch, baseline commit recorded in `baseline-commit.txt`. Feature under review: room availability check (`validation.ts`, `availability.ts`, `TimeSelector.tsx`, `App.tsx`).

## Review prompt (summary)

> Review the Smart Campus Room Checker availability feature (validation, core logic, UI input handling) for correctness, security, maintainability, testing and failure handling. Do NOT modify files. For each candidate finding give the file/line, a reproduction idea and a severity. Respect AGENTS.md (no dependency changes without human approval, no fixture changes, no weakening of tests).

## Candidate findings and verification

| ID | Area | Candidate finding | Location | Verification performed | Classification | Action |
|---|---|---|---|---|---|---|
| F1 | Correctness / failure handling | Out-of-range time entries are silently clamped (e.g. End 1500 → 1440), so the app checks an interval the user did not request and can report **Available** | `src/components/TimeSelector.tsx` `handleChange` (`Math.min(DAY_END_MINUTES, Math.max(0, …))`) | TC08 (Lecture Hall A, 1330–1500) failed before the fix: expected `INVALID_INPUT`, got `AVAILABLE` (`common-tests-before-fix.txt`) | **Confirmed**, high | **Fixed (FIX-01)** |
| F2 | Correctness / error feedback | An empty time field is coerced to 0, so the user gets a misleading `PAST_START_TIME` instead of "Times must be valid numbers" | `TimeSelector.tsx` `handleChange` (`if (raw.trim() === '') onChange(0)`) | TC09 failed before the fix: expected `INVALID_INPUT`, got `PAST_START_TIME` | **Confirmed**, medium | **Fixed (FIX-01)** |
| F3 | Security (SCA) | Unused runtime dependency `@supabase/supabase-js` pulls `ws@8.18.3` (GHSA-58qx-3vcg-4xpx, GHSA-96hv-2xvq-fx4p, high) into the production dependency tree | `package.json` dependencies | `grep supabase src` → 0 imports; `npm ls ws` shows the path via `@supabase/realtime-js`; `npm audit --omit=dev` → 1 high (`sca-audit-prod-before.txt`) | **Confirmed**, medium | **Fixed (FIX-02)**, approved by the student per AGENTS.md |
| F4 | Security hardening | No Content-Security-Policy, X-Frame-Options or X-Content-Type-Options headers; the preview server sends `Access-Control-Allow-Origin: *` | Hosting / `vite preview` | `curl -I http://localhost:4173` (`dast-local.txt`) | **Confirmed**, low (static app, no secrets, no cookies) | Deferred: must be set in the hosting configuration |
| F5 | Maintainability | Non-null assertions `room!` in `checkAvailability` depend on `validateBookingInputs` rejecting a null room. A future refactor could cause a runtime TypeError | `src/availability.ts` (`room!.blocked`, `room!.id`) | Code reading only. No current input reaches the line with `room === null` (covered by the NO_ROOM_SELECTED tests) | **Plausible / unverified** | Not fixed; noted as a limitation |
| F6 | Security (XSS) | Result or explanation text could inject HTML | `ResultBanner.tsx`, `ExplainSection.tsx` | SAST scan: 0 `dangerouslySetInnerHTML`/`innerHTML`/`eval` sinks (`sast-pattern-scan.txt`). React escapes text nodes. Inputs are numeric. Query-string reflection test: 0 | **Unsupported** | None |
| F7 | Accessibility | Selected room card exposes no selected state (`aria-pressed`) to screen readers | `src/components/RoomCard.tsx` | Code reading. Not tested with a screen reader | **Plausible / unverified** | Backlog |
| F8 | Security (SCA, dev only) | 25 advisories remain in the dev/test toolchain (vite, esbuild, vitest, tinypool…) | `package-lock.json` | `npm audit` before and after: 25. These packages are not shipped in `dist/`, and fixing them needs breaking major upgrades (e.g. vitest 5) | **Confirmed**, residual | Deferred: dependency upgrade needs separate review |

## Fixes

- **FIX-01** (`FIX-01_input-handling.diff`): `TimeSelector` passes the raw value through, with no clamping. Empty input becomes `NaN`, so `validation.ts` returns `INVALID_INPUT` with a visible message. `isSameCheck` uses `Object.is`, so a verdict produced with `NaN` inputs is still displayed (`NaN !== NaN`). The duration hint shows "Invalid" in red for `NaN`.
- **FIX-02** (`FIX-02_remove-supabase.diff`): removed the unused `@supabase/supabase-js`. Production audit went from 1 high to **0 vulnerabilities**.

## Verification after the fixes

- Common suite: 11/11 passed (`common-tests-after-fix.txt`). Before: 9/11.
- Full suite: 99/99 tests in 12 files. `npm run lint`, `npm run typecheck` and `npm run build` all exit 0 (`final-*.txt`).
- Existing tests were not removed or weakened. R-02 (Start 1500 → INVALID_INPUT) still passes without clamping.

## Incorrect or unsupported AI suggestions

- F6 (XSS) was raised as a risk, but the evidence does not support it.
- An early idea to "keep clamping but show a warning" was rejected. It would still check a different interval than the one the user typed and would diverge from the low-code version, which does not clamp.
