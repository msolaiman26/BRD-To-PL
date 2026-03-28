# ADO_USs_To_TCs

## What it does

A **fully ADO-native skill** that fetches existing User Story work items directly from Azure DevOps, generates thorough Test Cases from their acceptance criteria (in memory), and creates those Test Cases back in Azure DevOps as Test Case work items linked to their parent User Stories via the `TestedBy` relationship.

No local markdown files are read as input — all content flows from ADO to ADO. Two optional flags alter the write behaviour:

- `--save-local` — also saves generated TCs to `test_cases/<FeatureName>_TestCases.md`; ADO write still runs.
- `--local-only` — saves three local files and **skips all ADO write calls** (Step 4 and Step 5.5). ADO read (Step 2) still runs to fetch the User Stories. Files saved:
  - `test_cases/<FeatureName>_TestCases.md` — TC markdown (same format as `/USs_To_TCs`)
  - `test_cases/<FeatureName>_ADO_TCs[_<AgentName>].json` — TC mapping with `adoId: null` + `"localOnly": true`
  - `stories/<FeatureName>_ADO_IDs.json` — **real ADO US IDs** from Step 2, using the same slug keys as the markdown headings so `TCs_To_ADO` can resolve `TestedBy` links later

---

## Input

| Variable | Description |
| --- | --- |
| Feature tag | e.g. `add-employee` — queries ADO for all User Stories tagged with it |
| Area path | e.g. `MyProject\HR\Employee` — queries all User Stories under it |
| Work item IDs | Space-separated list of ADO work item IDs (e.g. `12345 12346`) |
| WIQL snippet | Used as-is after the `WHERE` clause in the ADO query |
| `config/ado-us-ids.json` | **Auto-detected.** Place a JSON file at the project root to supply US IDs without passing them manually. See format below. |
| `--save-local` | Optional. Saves generated TCs to `test_cases/<FeatureName>_TestCases.md`; ADO write still runs. |
| `--local-only` | Optional. Saves both `_TestCases.md` and `_ADO_TCs.json` locally; skips all ADO write calls (Step 4, Step 5.5). JSON uses `adoId: null` + `"localOnly": true`. |
| AI agent (auto-detected) | **No flag needed.** The skill reads `.env` to detect the active AI key (`ANTHROPIC_API_KEY` → `_Claude`, `OPENAI_API_KEY` → `_OpenAI`, `GEMINI_API_KEY` → `_Gemini`) and appends the suffix to the markdown filename automatically. No suffix is added if no key is found. |

### `config/ado-us-ids.json` format

The file is checked automatically at the project root before prompting for input. Supported formats:

```json
[12345, 12346, 12347]
```

```json
{ "ids": [12345, 12346, 12347] }
```

```json
{ "featureName": "Add_Employee", "ids": [12345, 12346, 12347] }
```

Including `featureName` lets the skill skip the derivation step and use it directly for output file naming.

If nothing is provided the skill asks for one of the above.

### Required environment variables

| Variable | Description |
| --- | --- |
| `AZURE_DEVOPS_ORG_URL` | e.g. `https://dev.azure.com/your-org` |
| `AZURE_PROJECT_NAME` | Your ADO project name |
| `AZURE_PERSONAL_ACCESS_TOKEN` | PAT with Work Items read/write and Test Plans read/write |

---

## Steps

### Step 1 — Validate Prerequisites

Resolves the query parameters, derives `FeatureName` (underscored) and `feature-slug` (lowercase-hyphenated), verifies ADO env vars are set, and runs an idempotency guard: if `test_cases/<FeatureName>_ADO_TCs[_<AgentName>].json` already exists the skill warns and requires an explicit `confirm overwrite` before continuing.

---

### Step 2 — Fetch User Stories from ADO

Writes and executes a temporary Node.js script that queries ADO via `azure-devops-node-api`, retrieves the matching User Story work items with their titles, descriptions, acceptance criteria, and tags. After fetching work items, it makes an additional `getComments()` call per story to retrieve work item comments (used by Step 2c for Definition of Done detection). Comment fetch failures are swallowed gracefully — a failed comment call never aborts the skill.

The temp file `tmp_us_raw.json` is written as `{ items, commentsMap }` where `commentsMap` maps each work item ID to its concatenated comment HTML.

```text
Fetched 3 User Stories from ADO:
  #12345: Add a New Employee Record
  #12346: Validate Required Fields on Employee Form
  #12347: Delete Employee with Confirmation Dialog
Generating Test Cases...
```

---

### Step 2c — Extract Definition of Done (automatic)

Runs automatically after Step 2 for every fetched User Story. Scans four sources in priority order (first match wins):

0. **`Custom.DefinitionofDone` custom ADO field** — checked first. If the field is present and non-empty, its HTML content is stripped and used directly. No further sources are scanned for that story. This field is silently absent on ADO configurations that do not define it.
1. `System.Description`
2. `Microsoft.VSTS.Common.AcceptanceCriteria`
3. ADO work item **comments** (fetched in Step 2)

Sources 1–3 use pattern matching:

| Pattern | Example |
| --- | --- |
| HTML / markdown heading titled "Definition of Done" (case-insensitive) | `<h2>Definition of Done</h2>` \| `## Definition of Done` |
| Bold / inline title anywhere in the text | `<b>Definition of Done</b>` \| `**Definition of Done**` |

All HTML tags are stripped from the matched DoD block. The result is stored as plain text alongside the story:

```json
{ "definitionOfDone": "- Code reviewed\n- Tests passing\n- Documented",
  "dodSource": "customField" }
```

`dodSource` is one of `"customField"`, `"description"`, `"acceptanceCriteria"`, `"comment"`, or `null`.
When no DoD is found in any source, both fields are `null` and Step 3 is unaffected.

When at least one story has a non-null DoD, the skill prints:

```text
Definition of Done found in 2 of 3 User Stories — will be included in TC generation.
  #12345 "Add a New Employee Record"          →  source: customField
  #12346 "Validate Required Fields on Form"   →  source: acceptanceCriteria
```

---

### Step 3 — Generate Test Cases (in memory)

For each User Story, generates Test Cases following the same quality standards as `/USs_To_TCs`. There is **no upper limit** on the number of TCs per story — generate as many as the AC scenarios and risk areas demand:

- Types covered: **Positive**, **Negative**, **Boundary**, **Security** (auth, injection, access control), **Performance** (response-time thresholds, load limits, concurrency) — wherever the feature context makes them applicable
- TC ID format: `TC-<TitleSlug>` where `TitleSlug` = 3–5 qualifier + subject words, underscore-joined (e.g. `TC-Valid_Employee_Creation`, `TC-Performance_Load_Limit`)
- Each TC: title, type, preconditions, steps[], expectedResult
- Builds ADO step XML (same rules as `TCs_To_ADO`)

**Definition of Done integration:** If Step 2c found a non-null `definitionOfDone` for a story, each DoD criterion is treated as an implicit acceptance criterion. Any criterion not already covered by a TC derived from the explicit AC gets a dedicated TC added. Type defaults to `Positive`; `Boundary` for constraint-type criteria; `Security` for access or quality-gate criteria; `Performance` for throughput or latency requirements.

**Gap analysis:** After the initial TC pass, the skill reviews coverage and identifies any AC scenarios, edge cases, security concerns, or performance aspects with no TC. Additional TCs are generated to close every identified gap before writing the JSON file.

Test Cases are held in memory.

---

### Step 3.5 — Save Test Cases to Local Markdown (`--save-local` or `--local-only`)

Skipped unless `--save-local` or `--local-only` was passed. Does not stop execution — Step 4 runs next (and is skipped for `--local-only`).

Serializes `testCases[]` to `test_cases/<FeatureName>_TestCases.md` using the **exact same
format** as `/USs_To_TCs` — grouped by parent User Story:

```markdown
### Story: US-<FeatureName>-<USTitleSlug>
**Test Case ID:** TC-<TitleSlug>: <Full Title in Title Case>
**Type:** Positive
**Preconditions:** User is logged in and on the Employees page.
**Steps:**
1. Click the "Add Employee" button.
2. Fill in all required fields with valid data.
3. Click "Save".
**Expected Result:** Employee record is created and appears in the list.
```

Output file: `test_cases/<FeatureName>_TestCases[_<AgentName>].md`
(suffix auto-detected from active API key in `.env`: `ANTHROPIC_API_KEY` → `_Claude`, `OPENAI_API_KEY` → `_OpenAI`, `GEMINI_API_KEY` → `_Gemini`; no suffix if no key found)

If `--local-only` was passed, execution stops here after confirming the file was saved.

---

### Step 4 — Create Test Case Work Items in ADO

Skipped when `--local-only` is passed.

Writes and executes a temporary Node.js script that creates each Test Case work item in ADO with:

- `System.Title` — TC title
- `System.Description` — preconditions
- `Microsoft.VSTS.TCM.Steps` — step XML
- `System.Tags` — `<feature-slug>; <type>`
- A `TestedBy-Reverse` relation link to the parent User Story work item

---

### Step 5 — Report and Save Mapping JSON

Always runs. Behaviour differs by mode:

- **Default / `--save-local`:** Saves `test_cases/<FeatureName>_ADO_TCs[_<AgentName>].json` with real ADO work item IDs. Prints the full creation summary.
- **`--local-only`:** Saves `test_cases/<FeatureName>_ADO_TCs[_<AgentName>].json` with `adoId: null` per TC and `"localOnly": true`. Prints a local-save summary. Step 5.5 is then skipped (null IDs cannot be used by `ADO_TCs_To_PLScript`).

Prints a summary table and saves the TC ID mapping:

```text
ADO_USs_To_TCs — Complete for: Add_Employee

US ADO ID   TC ID                        TC ADO ID   Status
────────────────────────────────────────────────────────────
#12345      TC-Valid_Employee_Creation   #67890      Created + Linked
#12345      TC-Invalid_Missing_Fields    #67891      Created + Linked
#12346      TC-Valid_Employee_List_View  #67892      Created + Linked
────────────────────────────────────────────────────────────
Total: 3 Test Cases created in ADO, 0 failed
Mapping saved: test_cases/Add_Employee_ADO_TCs_OpenAI.json
```

Temporary scripts are removed from the project root.

---

## All artifacts produced

| Artifact | Location | When produced |
| --- | --- | --- |
| TC mapping JSON (with ADO IDs) | `test_cases/<FeatureName>_ADO_TCs[_<AgentName>].json` | Default and `--save-local` runs |
| TC mapping JSON (adoId: null) | `test_cases/<FeatureName>_ADO_TCs[_<AgentName>].json` | `--local-only` runs — TCs not pushed to ADO |
| **US ADO ID mapping** | `stories/<FeatureName>_ADO_IDs.json` | **`--local-only` runs** — real US ADO IDs from Step 2; required by `TCs_To_ADO` later |
| Test Case work items | Azure DevOps | Default and `--save-local` runs only |
| Local TC markdown | `test_cases/<FeatureName>_TestCases[_<AgentName>].md` | `--save-local` and `--local-only` runs — suffix auto-detected from active API key in `.env` |

---

## Error handling

- Stops with a clear message if any required ADO env var is missing.
- Stops with an error if the User Stories query returns zero results.
- **Idempotency guard** — requires explicit `confirm overwrite` if the TC mapping file already exists; never creates duplicate Test Cases silently.
- **Graceful link failure** — if the `TestedBy` relation cannot be added (e.g. the parent US ID is not in ADO), the Test Case is still created and the warning is logged; execution continues.
- No auto-chaining — the orchestrator (`ADO_Full_Pipeline`) controls sequencing.

---

## Going from ADO User Stories → Playwright scripts

After `ADO_USs_To_TCs` completes (Step 5), **Step 5.5 automatically patches
`config/testCaseFilter.js`** with the new ADO TC IDs — append-only, no existing
entries or comments are touched. This means you can run `ADO_TCs_To_PLScript`
immediately without any manual step.

```text
1.  /ADO_USs_To_TCs <feature-tag-or-ids>
         └─ Creates TCs in ADO
         └─ Saves test_cases/<FeatureName>_ADO_TCs.json
         └─ Step 5.5 patches config/testCaseFilter.js (append-only)

2.  /ADO_TCs_To_PLScript <ModuleName>
         └─ Fetches TCs from ADO → generates 4-layer Playwright scripts
         └─ Auto-chains to Polish_Generated_Code
```

### Step 5.5 behaviour

| Case | Action |
| --- | --- |
| Module already exists in filter | Appends only IDs not already present; skips duplicates |
| Module does not exist | Adds new module entry + adds to `activeModules` |
| `config/testCaseFilter.js` missing | Warns and skips — does not fail |
| All new IDs already present | Prints "no changes" and exits cleanly |
| Some TCs failed to create in ADO | Only successful IDs are added to the filter |

---

## When to use this vs. related skills

| Scenario | Use |
| --- | --- |
| Fetch User Stories from ADO, generate TCs, push TCs back to ADO | `ADO_USs_To_TCs` |
| Same as above but also save TCs locally as a markdown file | `ADO_USs_To_TCs --save-local` |
| Fetch ADO USs → generate TCs → save all three files locally (no ADO write) | `ADO_USs_To_TCs --local-only` |
| After `--local-only`, merge Claude + OpenAI TC sets into one | `Merge_TC_Sets` |
| After merge (or directly after `--local-only`), push TCs to ADO + create Test Plan | `TCs_To_ADO` |
| After `TCs_To_ADO`, generate Playwright scripts from local markdown | `TCs_To_PLScript` |
| After `ADO_USs_To_TCs` (default/save-local), generate Playwright scripts from ADO | `ADO_TCs_To_PLScript` (filter auto-patched by Step 5.5) |
| Already have a local `TestCases.md`, want to push to ADO | `TCs_To_ADO` |
| Full BRD → local files + ADO in one command | `ADO_Full_Pipeline` |
| Generate Test Cases from a local User Stories markdown file (no ADO) | `USs_To_TCs` |

---

## Complete flow

```text
<feature tag / area path / IDs / WIQL>  [--save-local | --local-only]
      │
      ▼ Step 1 — validate env vars + idempotency guard
      │
      ▼ Step 2 — fetch User Stories from ADO (read-only) ─────► (in memory: stories[])
      │           + fetch comments per story (getComments)
      │
      ▼ Step 2c — detect Definition of Done ──────────────────► definitionOfDone + dodSource
      │             sources: Custom.DefinitionofDone (field) → description →
      │                      acceptanceCriteria → comments (first match wins)
      │             null when no DoD found — Step 3 unaffected
      │
      ▼ Step 3 — generate Test Cases (in memory) ────────────► (in memory: testCases[])
      │           AC-derived TCs + DoD-derived TCs (when definitionOfDone non-null)
      │
      ▼ Step 3.5 — save local markdown (--save-local/--local-only)
      │             └─ test_cases/<FeatureName>_TestCases.md
      │
      ▼ Step 4 — create TC work items in ADO ─────────────────► ADO Test Case WIs
      │           (SKIPPED for --local-only)                     (TestedBy link → parent US)
      │
      ▼ Step 5 — save mapping files
      │           default / --save-local:
      │             └─ test_cases/<FeatureName>_ADO_TCs.json  (adoId = real ADO WI ID)
      │           --local-only (all three saved locally):
      │             └─ test_cases/<FeatureName>_TestCases.md  (already done in Step 3.5)
      │             └─ test_cases/<FeatureName>_ADO_TCs.json  (adoId = null, localOnly: true)
      │             └─ stories/<FeatureName>_ADO_IDs.json     (real US ADO IDs from Step 2)
      │
      ▼ Step 5.5 — patch config/testCaseFilter.js ────────────► filter updated (append-only)
                   (SKIPPED for --local-only)
```
