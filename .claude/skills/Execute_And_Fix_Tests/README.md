# Execute_And_Fix_Tests Skill

Runs Playwright tests, diagnoses failures by live-inspecting the app through the Playwright MCP
browser, applies targeted fixes, and re-runs until the selected scope is green.

## Usage

```
/Execute_And_Fix_Tests                                     ← run all tests
/Execute_And_Fix_Tests all                                 ← same as above
/Execute_And_Fix_Tests tests/generated/Products            ← Products module only
/Execute_And_Fix_Tests tests/generated/Products/tc-4778-verify-products-page-content.spec.ts
/Execute_And_Fix_Tests TC-4778                             ← by TC ID (--grep)
/Execute_And_Fix_Tests Products                            ← module name shorthand
/Execute_And_Fix_Tests --grep "TC-477"                     ← raw grep pattern
```

## What it does

| Step | Action |
|---|---|
| 0 | Resolves the scope to a Playwright CLI command |
| 1 | Runs `npx playwright test <scope>` with list+JSON reporter |
| 2 | Parses failures — TC ID, failing method, error message, category |
| 3 | Live-inspects the real app via Playwright MCP (snapshot, screenshot, click, evaluate) |
| 4 | Classifies each failure and plans the minimal fix |
| 5 | Applies fixes (locator file → page class → spec, in that order) |
| 6 | Re-runs the same scope and loops until green or BLOCKED |
| 7 | Caps at 2 fix iterations; reports BLOCKED failures with next-steps |
| 8 | Prints a final summary table of results and modified files |

## Failure categories handled

| ID | Pattern | Fix target |
|---|---|---|
| LOCATOR | `TimeoutError: waiting for locator(...)` | `src/locators/<page>-page-locators.ts` |
| LOCATOR-STRICT | `strict mode violation` — multiple elements | narrow selector or add `.first()` |
| TEXT | `toHaveText` / `toContainText` mismatch | assertion string in page method |
| ASSERTION | unexpected assertion value | assertion logic in page method |
| METHOD-MISSING | `is not a function` | add method to page class |
| NAVIGATION | 404 / redirect on `goto` | URL in `src/utils/urls.ts` |
| TIMING | element visible only after async update | `waitForLoadState` in page method |
| AUTH | 401 / 403 on API calls | instruct user to run `npm run auth:setup` |
| COMPILE | TypeScript error prevents run | fix type in page class or spec |

## Key principle

> Inspect before fixing — the Playwright MCP browser is used to see the **real** DOM
> before any selector or text change is written. No guessing.

## Fix order

1. `src/locators/<page>-page-locators.ts` — selector/metadata update (safest)
2. `src/pages/<page>-page-self-healing.ts` — method logic, assertion text, missing methods
3. `tests/generated/<Module>/*.spec.ts` — last resort, only if the spec data is wrong
4. `src/utils/urls.ts` — if a route constant is wrong
