# GitHub Actions Workflows

## execute-and-fix-tests.yml — Execute & Fix Playwright Tests

Runs the [`Execute_And_Fix_Tests`](../../.claude/skills/Execute_And_Fix_Tests/README.md) Claude Code skill in CI.
The skill executes the Playwright suite, live-inspects failures against the running app via the Playwright MCP browser, applies targeted fixes to locators / page objects / specs, and re-runs until the selected scope is green (up to 3 total executions). Any fixes it applies are committed to a dedicated branch and a pull request is opened automatically.

---

### Triggers

| Trigger | Condition |
|---|---|
| **Manual** (`workflow_dispatch`) | Run from the Actions tab with optional scope and URL overrides |
| **Pull request** | Any PR that touches `tests/generated/**`, `src/pages/**`, or `src/locators/**` >> Disabled by default |
| **Push** | Any push to a `feature/**` branch  >> Disabled by default|

---

### Inputs (workflow_dispatch only)

| Input | Default | Description |
|---|---|---|
| `test_scope` | *(empty — all tests)* | Scope passed to the skill. Accepts: `all`, a folder path (`tests/generated/Products`), a single spec file, a TC ID (`TC-4778`), a module name (`Products`), or a `--grep <pattern>` |
| `base_url` | Value of `BASE_URL` repo variable | Override the target application URL for this run |
| `commit_fixes` | `true` | Whether to commit and push any fixes the skill applies |

---

### Required secrets & variables

Configure these in **Settings → Secrets and variables → Actions** before running the workflow.

#### Secrets

| Name | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | **Yes** | Authenticates the Claude Code CLI and the Anthropic self-healing locator provider |
| `PLAYWRIGHT_AUTH_STATE` | **Yes** | Base-64-encoded contents of `playwright-auth.json` (see [Auth setup](#auth-setup)) |
| `OPENAI_API_KEY` | No | OpenAI self-healing locator fallback |
| `GEMINI_API_KEY` | No | Google Gemini self-healing locator fallback |

#### Variables

| Name | Default | Description |
|---|---|---|
| `BASE_URL` | `https://az-chem-synth.vercel.app/` | Target application URL |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model used by the self-healing locator |

---

### Auth setup

The workflow needs a pre-authenticated browser state (`playwright-auth.json`) to run tests that require login. Generate it once locally, then store it as a GitHub secret:

```bash
# 1. Generate auth state on your machine
npm run auth:setup          # produces playwright-auth.json

# 2. Base-64 encode it
base64 playwright-auth.json | pbcopy       # macOS — copies to clipboard
# Windows PowerShell alternative:
[Convert]::ToBase64String([IO.File]::ReadAllBytes("playwright-auth.json")) | clip

# 3. In GitHub: Settings → Secrets → New repository secret
#    Name:  PLAYWRIGHT_AUTH_STATE
#    Value: <paste>
```

When the auth state expires, repeat the three steps above and update the secret.

---

### What the workflow does — step by step

```
Checkout repo (full history)
        ↓
Node 20 + npm ci
        ↓
Install Playwright browsers (Chromium)
        ↓
Restore playwright-auth.json from secret
        ↓
Write .env  ← BASE_URL, AI provider keys
        ↓
npm install -g @anthropic-ai/claude-code
        ↓
claude --dangerously-skip-permissions -p "/Execute_And_Fix_Tests <scope>"
    │
    ├─ STEP 0   Read .env (BASE_URL, active AI provider)
    ├─ STEP 1   Resolve scope → Playwright CLI args
    ├─ STEP 2   Initial test run (list + HTML + JSON reporters)
    ├─ STEP 3   Parse failures → table (TC ID, method, error, category)
    ├─ STEP 4   Live-inspect each failing element via Playwright MCP browser
    ├─ STEP 5   Classify + plan minimal fix per failure
    ├─ STEP 6   Apply fixes (locator file → page class → spec, in order)
    ├─ STEP 7   Re-run (up to 2 more times)
    ├─ STEP 8   Tag unresolvable failures with test.fixme
    └─ STEP 9   Print final summary table
        ↓
Detect changed files (src/locators/, src/pages/, tests/generated/)
        ↓
If fixes exist AND commit_fixes=true:
    git checkout -b fix/playwright-tests-<run-id>
    git commit + push
    gh pr create → PR against the triggering branch
        ↓
Upload artifacts:
    playwright-report/          (HTML report, 14-day retention)
    test-results/ + skill-output.txt
        ↓
Write job summary (scope, BASE_URL, fix status, skill output tail)
```

---

### Fix categories handled

| Category | Error pattern | Fix target |
|---|---|---|
| `LOCATOR` | `TimeoutError: waiting for locator(...)` | `src/locators/<page>-page-locators.ts` |
| `LOCATOR-STRICT` | `strict mode violation — resolved to N elements` | Narrow selector or add `.first()` |
| `TEXT` | `toHaveText` / `toContainText` mismatch | Assertion string in page method |
| `ASSERTION` | Unexpected assertion value | Assertion logic in page method |
| `METHOD-MISSING` | `is not a function` | Add method to page class |
| `NAVIGATION` | 404 / redirect on `goto` | URL in `src/utils/urls.ts` |
| `TIMING` | Element visible only after async update | `waitForLoadState` in page method |
| `AUTH` | 401 / 403 on API calls | Instructs re-run of `npm run auth:setup` |
| `COMPILE` | TypeScript error prevents run | Fix type in page class or spec |

---

### Artifacts produced

| Artifact | Retention | Contents |
|---|---|---|
| `playwright-report-<run-id>` | 14 days | Playwright HTML report — open `index.html` in a browser |
| `test-results-<run-id>` | 14 days | `test-results/` traces, `test-results/report.json`, `skill-output.txt` |

To view the HTML report locally after downloading:

```bash
unzip playwright-report-<run-id>.zip -d playwright-report
npx playwright show-report playwright-report
```

---

### Fix branch & PR

When the skill modifies files, the workflow automatically:

1. Creates branch `fix/playwright-tests-<run-id>`
2. Stages only the files touched by the skill (`src/locators/`, `src/pages/`, `tests/generated/`)
3. Commits with a message that lists the run ID, scope, trigger, and changed files
4. Opens a pull request against the branch that triggered the workflow

**Review checklist for fix PRs:**
- Confirm locator changes match the real DOM (check the workflow log for MCP observations)
- Confirm assertion text changes reflect actual app copy
- Investigate any `test.fixme` entries — each should become a tracked bug

---

### Running manually

1. Go to **Actions → Execute & Fix Playwright Tests → Run workflow**
2. Fill in the inputs:
   - `test_scope` — leave blank for the full suite, or enter e.g. `Products`, `TC-4778`, `tests/generated/Employee`
   - `base_url` — leave blank to use the repo variable
   - `commit_fixes` — `true` to push a fix branch, `false` for a dry-run report only
3. Click **Run workflow**

---

### Related skills

| Skill | Purpose |
|---|---|
| [`Execute_And_Fix_Tests`](../../.claude/skills/Execute_And_Fix_Tests/README.md) | The skill this workflow wraps |
| [`Polish_Generated_Code`](../../.claude/skills/Polish_Generated_Code/README.md) | Post-generation cleanup (run before this) |
| [`TCs_To_PLScript`](../../.claude/skills/TCs_To_PLScript/README.md) | Generates the spec files this workflow tests |
| [`BRD_Full_Pipeline`](../../.claude/skills/BRD_Full_Pipeline/README.md) | End-to-end pipeline that generates all artifacts |
