# BRD → Playwright — AI-Powered Test Automation Pipeline

> Turn a Business Requirements Document into production-ready, self-healing Playwright tests in minutes — powered by Claude Code skills and Azure DevOps integration.

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen)
![Playwright](https://img.shields.io/badge/Playwright-1.58-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## Overview

`qa-automation-agent` is an end-to-end QA automation pipeline that reads a BRD (any format: `.md`, `.pdf`, `.docx`, `.txt`) and produces a full Playwright TypeScript test suite — including locator repositories, self-healing page objects, fixture wiring, and spec files — all committed to a feature branch and optionally pushed to Azure DevOps as Test Plans and Test Cases.

The pipeline is driven by modular **Claude Code skills** that can be run individually or chained together. A 3-phase self-healing strategy means tests keep running even when the UI changes, escalating from CSS/XPath selectors to semantic Playwright queries to live AI-powered healing via Playwright MCP.

```
BRD File
   │
   ▼  Phase 1
User Stories ──────────────────────────────► ADO User Story Work Items
   │
   ▼  Phase 2
Test Cases ────────────────────────────────► ADO Test Plan + Suite + TC Work Items
   │
   ▼  Phase 3
Playwright Specs ──────────────────────────► src/locators/ + src/pages/ + tests/generated/
   │
   ▼  Phase 4
Feature Branch ────────────────────────────► git push → CI pipeline
```

---

## Features

- **Full pipeline in one command** — `/ADO_Full_Pipeline` takes a BRD and produces everything: stories, test cases, page objects, specs, and Azure DevOps work items
- **3-phase self-healing locators** — Primary CSS/XPath → Semantic Playwright strategies → AI-powered healing via live ARIA snapshots (Playwright MCP + Claude)
- **Modular skills** — run any phase independently; resume mid-pipeline from stories, test cases, or ADO work items
- **Azure DevOps integration** — creates Test Plans, Test Suites, User Story and Test Case work items with proper linking (`TestedBy`)
- **Multi-AI provider support** — Claude (preferred), Gemini, or OpenAI as fallback healing providers
- **Soft assertions** — collect all assertion failures in a test before failing, with screenshots per failure
- **Winston + Playwright step integration** — every action and assertion is logged with step numbers, timings, and HTML report integration
- **Post-healing reports** — end-of-test summary showing which locators healed and via which strategy
- **CI/CD-ready** — Azure DevOps YAML pipeline with streaming Claude Code output to live logs
- **Autonomous test-fix loop** — `/Execute_And_Fix_Tests` runs tests, inspects failures with a live browser, patches locators/specs, and re-runs until passing (max 3 iterations)

---

## Prerequisites

| Requirement | Notes |
|---|---|
| Node.js ≥ 18 | `node --version` to verify |
| Claude Code CLI | `npm install -g @anthropic-ai/claude-code` |
| Playwright browsers | `npx playwright install` (run after `npm install`) |
| `ANTHROPIC_API_KEY` | Required for AI healing and pipeline skills |
| Azure DevOps PAT | Optional — needed only for ADO integration |

---

## Getting Started

```bash
# 1. Clone and install
git clone <repo-url>
cd BRD-To-PLScript
npm install
npx playwright install

# 2. Configure environment
cp .env.example .env   # then fill in your API keys (see Environment Variables below)

# 3. Initialize workspace folders (optional — BRD_Full_Pipeline auto-creates them)
claude "/Setup_Workspace"

# 4. Verify tests run
npm test
```

---

## Pipeline Skills

Each skill is invoked inside Claude Code via `/SkillName`. Skills can be chained (full pipeline) or run individually.

| Skill | Entry Point | What It Does |
|---|---|---|
| `/ADO_Full_Pipeline` | BRD file | Full pipeline: BRD → Stories → TCs → Playwright + push to ADO + commit feature branch |
| `/BRD_Full_Pipeline` | BRD file | Full pipeline, local only (no ADO) |
| `/BRD_To_USs` | BRD file | BRD → User Stories → `stories/<Feature>_UserStories.md` (+ optional ADO push) |
| `/USs_To_TCs` | Stories file | User Stories → Test Cases → `test_cases/<Feature>_TestCases.md` |
| `/TCs_To_PLScript` | TC file / glob | Test Cases → Playwright locators, page objects, spec files |
| `/ADO_USs_To_TCs` | ADO fetch | Pull User Stories from ADO, generate + push Test Cases as work items |
| `/TCs_To_ADO` | TC markdown file | Push local Test Cases to ADO Test Plan + Suite |
| `/Execute_And_Fix_Tests` | Scope | Autonomous run-inspect-fix loop until all tests pass |
| `/Polish_Generated_Code` | — | Post-generation cleanup: locator extraction, method grouping, stub implementation |
| `/Setup_Workspace` | — | Create required folder structure |

### Entry-Point Control (mid-pipeline resume)

Pass one of these as the **Prompt override** parameter when re-queuing the ADO pipeline (or as the prompt when invoking locally):

| Keyword | Resumes From |
|---|---|
| `from stories Add_Employee` | Existing `stories/Add_Employee_UserStories.md` |
| `from test-cases Add_Employee` | Existing `test_cases/Add_Employee_TestCases.md` |
| `from ado-stories Add_Employee` | Re-push stories to ADO only |
| `from ado-test-cases Add_Employee` | Re-push test cases to ADO only |
| `status Add_Employee` | Check current pipeline state |

---

## Project Structure

```
BRD-To-PLScript/
│
├── brd/                          # Input BRDs (.md, .pdf, .docx, .txt, .html)
│   └── README.md                 # BRD authoring conventions
│
├── stories/                      # Generated User Stories (auto-created)
│   └── <Feature>_UserStories.md
│
├── test_cases/                   # Generated Test Cases (auto-created)
│   └── <Feature>_TestCases.md
│
├── src/
│   ├── locators/                 # Element selector repositories (pure data, zero runtime deps)
│   │   └── <page>-page-locators.ts
│   ├── pages/                    # Self-healing page objects (extend SelfHealingPageBase)
│   │   ├── pom-lazy-self-healing.ts   # POM manager — lazy-loads pages, aggregates healing reports
│   │   └── <page>-page-self-healing.ts
│   ├── utils/                    # Shared helpers
│   │   ├── self-healing-locator.ts    # 3-phase healing engine + AIHealingProvider interface
│   │   ├── advanced-actions-helper.ts # Playwright action wrappers with logging + step tracking
│   │   ├── advanced-assertions-helper.ts  # Assertion library with soft-assert + screenshots
│   │   ├── playwright-mcp-provider.ts # Claude/Gemini MCP-based healing provider
│   │   ├── step-runner.ts         # Auto-wraps calls in Playwright test.step()
│   │   ├── Logger.ts              # Winston logger (console + file + HTML)
│   │   └── urls.ts                # URL management & environment routing
│   └── factories/                # Helper/provider instantiation
│
├── tests/
│   ├── fixtures/
│   │   └── self-healing-fixture.ts    # Custom Playwright fixture: AI provider, session, logging
│   └── generated/                # Auto-generated spec files (one per test case)
│       └── <Module>/
│           └── tc-<id>-<slug>.spec.ts
│
├── pipelines/
│   ├── ai-generation.yml         # Azure DevOps CI/CD pipeline (Stage 1: Generate, Stage 2: Fix)
│   └── ci-ai-pipeline.md         # Pipeline documentation
│
├── .claude/
│   └── skills/                   # Claude Code skill definitions (SKILL.md + README.md each)
│
├── playwright.config.ts
├── tsconfig.json
└── .env                          # Environment variables (see below — never commit)
```

---

## Self-Healing Architecture

Every element interaction goes through `SelfHealingLocator`, which tries three strategies before failing:

```
Test calls: await this.usernameInput.get()
                │
                ▼  Phase 1 — Primary Selector
         CSS/XPath from locator repo
         (e.g. input[name="username"])
                │ FAIL
                ▼  Phase 2 — Semantic Playwright Strategies
         getByRole('textbox', { name: 'Username' })
         getByLabel('Username')
         getByPlaceholder('Username')
         getByTestId(...)
                │ FAIL
                ▼  Phase 3 — AI Healing (Playwright MCP)
         AIHealingProvider.suggestSelector(description, ariaSnapshot)
         → Claude/Gemini receives live ARIA tree + plain-English description
         → Returns working selector
                │
                ▼  Locator resolved — test continues
```

After each test, a healing report is printed:

```
[SelfHealing] LoginPage healing summary:
  ✓ usernameInput — resolved via PRIMARY
  ⚠ loginButton   — HEALED via Semantic: getByRole('button', { name: 'Login' })
  ⚠ errorMessage  — HEALED via AI: [data-testid="login-error"]
```

**Key classes:**

| Class | File | Role |
|---|---|---|
| `SelfHealingLocator` | `src/utils/self-healing-locator.ts` | 3-phase healing engine |
| `SelfHealingPageBase` | `src/pages/` (base class) | Auto-discovers locators, provides `this.actions` + `this.assert` |
| `POMLazySelfHealing` | `src/pages/pom-lazy-self-healing.ts` | Lazy-loads page instances; aggregates healing reports |
| `PlaywrightMCPHealingProvider` | `src/utils/playwright-mcp-provider.ts` | Claude-powered Phase 3 healing via live ARIA snapshots |

---

## Running Tests

```bash
# Run all tests
npm test

# Run tests for a specific module (set MODULE env var)
MODULE=Login npm run test:module

# Run a single spec file
npx playwright test tests/generated/Login/tc-3874-verify-login-page.spec.ts

# Run tests matching a tag
npx playwright test --grep @smoke

# Show the HTML test report
npm run report

# Clear cached authentication state (re-triggers login flow)
npm run auth:reset

# List all available test modules
npm run modules:list
```

---

## Environment Variables

Create a `.env` file at the project root (never commit it — it is git-ignored):

| Variable | Required | Description |
|---|---|---|
| `ENV` | Yes | Test environment: `test` or `staging` |
| `LOG_LEVEL` | No | Winston verbosity: `silly` \| `debug` \| `verbose` \| `info` \| `warn` \| `error` (default: `debug`) |
| `ANTHROPIC_API_KEY` | Yes | Claude API key — used for pipeline generation and AI healing |
| `ANTHROPIC_MODEL` | No | Claude model ID (default: `claude-sonnet-4-5`) |
| `GEMINI_API_KEY` | No | Gemini API key — fallback AI healing provider |
| `OPENAI_API_KEY` | No | OpenAI API key — alternative AI provider |
| `AZURE_DEVOPS_ORG_URL` | ADO only | `https://dev.azure.com/<your-org>` |
| `AZURE_PERSONAL_ACCESS_TOKEN` | ADO only | PAT with Work Items (R/W) + Test Management (R/W) + Code (R) scopes |
| `AZURE_PROJECT_NAME` | ADO only | ADO project name (e.g. `AZ`) |
| `BASE_URL` | No | Base URL of the application under test |
| `APP_IN_OPERATION` | No | Set to `true` when the app is live — enables live ARIA snapshots during generation |
| `REPO_PATH` | No | Repo root path (default: `./`) |
| `TEST_DIRECTORY` | No | Path to generated tests (default: `./tests/generated`) |

---

## Azure DevOps Pipeline

The pipeline at `pipelines/ai-generation.yml` has two stages:

**Stage 1 — AI Generation** (runs on manual queue):
- Invokes `/ADO_Full_Pipeline` via Claude Code CLI
- Streams tool call output to the ADO pipeline log in real time
- Publishes `generated-stories` and `generated-test-cases` artifacts
- Pushes a `feature/<Feature>` branch with all generated artifacts

**Stage 2 — Execute & Fix Tests** (currently disabled — enable when app is deployed):
- Invokes `/Execute_And_Fix_Tests`
- Autonomous run → inspect → fix loop (max 3 iterations)
- Publishes `test-reports` and `playwright-report` artifacts

### Variable Group Setup

Create a variable group named `ai-generation-secrets` in **Pipelines → Library**:

| Variable | Secret |
|---|---|
| `ANTHROPIC_API_KEY` | Yes |
| `AZURE_DEVOPS_ORG_URL` | No |
| `AZURE_PERSONAL_ACCESS_TOKEN` | Yes |
| `AZURE_PROJECT_NAME` | No |
| `BASE_URL` | No |

Link the variable group to the pipeline under **Edit → Variables → Variable groups**.

### Queuing a Run

```
BRD file path:    brd/Add_Employee.md
Prompt override:  (use BRD file)          ← leave default to run full pipeline
Test scope:       Add_Employee
```

To resume mid-pipeline:
```
Prompt override:  from test-cases Add_Employee
```

---

## BRD Authoring Guide

Place BRD files in `brd/`. Supported formats: `.md`, `.txt`, `.docx`, `.doc`, `.html`, `.pdf`.

Name files as `<FeatureName>.<ext>` (e.g. `Add_Employee.md`). Recommended structure:

```markdown
# Add Employee

## Overview
Brief description of the feature.

## Goals
- Goal 1
- Goal 2

## Functional Requirements
- REQ-1: ...
- REQ-2: ...

## Acceptance Criteria
- [ ] Criterion 1
- [ ] Criterion 2

## Out of Scope
- ...
```

See `brd/README.md` for the full convention guide.

---

## Contributing

### Locator Selector Priority

Write selectors in this order (best → last resort):

1. `[data-testid="submit-btn"]` — test-id attribute
2. `button[type="submit"]`, `input[name="username"]` — ARIA-stable CSS
3. `button:has-text("Save")` — text-based CSS
4. `//button[@aria-label='Save']` — XPath (last resort)

Always fill in the `metadata.description` field — it's the plain-English fallback for Phase 3 AI healing.

### Page Object Conventions

- Extend `SelfHealingPageBase`
- Declare all locators as `readonly SelfHealingLocator` properties
- Action methods: use `this.actions.*`, return `Promise<void>`, no `test.step()` calls inside
- Assertion methods: use `this.assert.*`, return `Promise<void>`, always prefixed with `assert`
- Mask sensitive data: `this.actions.fill(loc, password, 'Fill password', true)`

### When to Use Which Skill

| Scenario | Skill |
|---|---|
| Full pipeline from a new BRD | `/ADO_Full_Pipeline` or `/BRD_Full_Pipeline` |
| Regenerate specs after updating test cases | `/TCs_To_PLScript` |
| Push existing local TCs to ADO | `/TCs_To_ADO` |
| Fix failing tests after a UI change | `/Execute_And_Fix_Tests` |
| Clean up generated TypeScript | `/Polish_Generated_Code` |
| Fetch ADO stories and generate TCs | `/ADO_USs_To_TCs` |

---

## License

MIT
