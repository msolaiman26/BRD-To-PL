# TCs_To_PLScript — AutomationEngineerSkill

## What it does

Synthesizes **production-ready Playwright TypeScript automation scripts** from manual Test Cases,
following the project's **self-healing TAF architecture** (4-layer output). Acts as a Lead QA
Automation Engineer, producing code that integrates directly with `SelfHealingPageBase`,
`AdvancedActionsHelper`, `AdvancedAssertionsHelper`, and the `selfHealingFixture` fixture.

---

## Input

`{{test_cases}}` is resolved in priority order (flag tokens are stripped first):

1. **File path / glob** — e.g. `test_cases/Reagents_TestCases.md` or `test_cases/*_TestCases.md`
   → reads and concatenates all matching files.
2. **Auto-discover** — if empty or omitted → scans `test_cases/*_TestCases.md` and:
   - 1 file found → reads it automatically.
   - Multiple files → lists them and asks which to process (or "all").
   - None found → stops with an error message.
3. **Inline markdown** — paste TC content directly (starts with `#` or `TC-` lines) → used as-is.

The skill confirms the resolved source before proceeding:
`Reading TCs from: test_cases/Reagents_TestCases.md`

---

## Flags

**`--execute-tests=<true|false>`** (default: `false`)

When `true`, runs the generated specs after saving (up to 2 rounds with fixes), then proceeds to Polish + PR with an 80% pass-rate gate.
When `false` or omitted, saves all files and proceeds directly to Polish + PR — no test run.

---

## Output — 4 layers per feature

| Layer | Output | Action |
| ----- | ------ | ------ |
| 1 — Locators | `src/locators/<page>-page-locators.ts` | Created or extended |
| 2 — Page class | `src/pages/<page>-page-self-healing.ts` | Created or extended |
| 3 — POM registration | `src/pages/pom-lazy-self-healing.ts` | Updated in-place |
| 4 — Spec files | `tests/generated/<Module>/tc-<id>-<title-slug>.spec.ts` | One per TC |

Chains automatically into `/Polish_Generated_Code` when complete, scoped to only the module(s) processed in this run.

---

## Spec file naming

Format: `tc-<id>-<title-slug>.spec.ts` — **both tokens are always present**.

**`<id>` resolution (priority order):**

1. **ADO numeric ID** — looked up from `test_cases/<Feature>_ADO_TCs.json` `mapping` object
   (e.g. `"TC-Boundary_Max_Length_First_Name": 382` → `382`)
2. **Numeric TC ID** — strip `TC-` from a numeric ID (e.g. `TC-3914` → `3914`)
3. **Text-based fallback** — strip `TC-`, replace underscores with hyphens, lowercase
   (only when no mapping file exists)

**`<title-slug>`** — TC title lowercased and hyphenated.

Examples:

- `TC-3914` + `"Verify Reagents Page Not Accessible"` → `tc-3914-verify-reagents-page-not-accessible.spec.ts`
- `TC-Boundary_Max_Length_First_Name` (ADO ID 382) + `"Enter First Name at Maximum Allowed Character Length"` → `tc-382-boundary-max-length-first-name-enter-first-name-at-maximum-allowed-character-length.spec.ts`
- `TC-Valid_Admin_PIM_Navigation` (no mapping file) + `"Valid Admin Navigation to Add Employee Tab"` → `tc-valid-admin-pim-navigation-valid-admin-navigation-to-add-employee-tab.spec.ts`

**Existing file handling (stale detection is MANDATORY before every write):**

| Situation | Action |
| --------- | ------ |
| Different filename matches the same `<title-slug>` | `git mv` stale file → `<stale-base>_old.spec.ts`; write fresh spec |
| Exact filename already exists | `git mv` existing → `tc-<id>-<title-slug>_old.spec.ts`; write fresh spec |
| No existing file | Write directly |

The `_old` copy is kept in git history so no work is ever silently lost.

**Duplicate / re-submitted TCs:** If the same TC key appears more than once in the input, the
last occurrence wins and a warning is printed.

---

## Key rules applied

- **Self-healing locators** — Every element is a `SelfHealingLocator` wired via `SelfHealingLocator.from()` — 3-phase healing (primary → semantic → AI)
- **SelfHealingPageBase** — All page classes extend `SelfHealingPageBase`; actions use `this.actions.*`, assertions use `this.assert.*`
- **No bare `page.*`** — Direct Playwright page calls are forbidden in page objects — always go through helpers
- **Fixture pattern** — Specs import `{ test } from '../../fixtures/self-healing-fixture'` and access pages via `pomSelfHealing.<page>.*`
- **No `test.step()` in specs** — Step wrapping is automatic via `StepRunner.step()` inside helpers — test bodies call page methods directly
- **TC tags in title** — Test title format: `TC-<id>: <Title> @P<priority> @<Module>` — enables `--grep "TC-3914"`, `--grep @P1`, `--grep @Reagents`
- **`test.fixme` by default** — All generated specs use `test.fixme(...)` instead of `test(...)`. Marks the test as known-pending; remove `.fixme` manually once the feature is verified

---

## Pipeline position

```text
BRD_To_USs / ADO_USs_To_TCs
        ↓
  USs_To_TCs / ADO_USs_To_TCs
        ↓
[TCs_To_PLScript]  ← you are here
        ↓  auto-continues
Polish_Generated_Code <ModuleName>  ← scoped to this run only
```

> Polish is invoked with the module name(s) processed in this run so it only touches the
> files created or modified during this execution — not every file in the project.

Also invoked directly from `BRD_Full_Pipeline` and `ADO_Full_Pipeline` (EXECUTE & FIX and
CREATE PR phases are always skipped when called from a pipeline orchestrator).

---

## Example invocations

```bash
# Generate scripts only (default — no test run)
/TCs_To_PLScript

# Generate from a specific file, no test run
/TCs_To_PLScript test_cases/Employee_TestCases.md

# Generate and run tests, create PR if pass rate > 80%
/TCs_To_PLScript --execute-tests=true

# Generate from a glob, run tests
/TCs_To_PLScript test_cases/*_TestCases.md --execute-tests=true
```

The skill will:

1. Parse `--execute-tests` flag (default: `false`)
2. Infer page names and derive file naming tokens from TC titles
3. Create or extend `src/locators/<page>-page-locators.ts` with selectors inferred from TC steps
4. Create or extend `src/pages/<page>-page-self-healing.ts` with action + assertion methods
5. Register new pages in `src/pages/pom-lazy-self-healing.ts`
6. Write one `tests/generated/<Module>/tc-<id>-<title-slug>.spec.ts` per TC using `test.fixme()`
   (renames stale files; overwrites if TC was updated; deduplicates if TC appears twice)
7. **If `--execute-tests=true`:** run tests (up to 2 rounds) and fix failures
8. Invoke `/Polish_Generated_Code <ModuleName>` (scoped to the module(s) processed in this run)
9. Open a PR (pass rate > 80% required when tests ran; always opens when tests skipped)
