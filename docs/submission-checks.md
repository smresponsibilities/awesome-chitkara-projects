# Submission checks and troubleshooting

## First-time contributor dry run

1. Open the project suggestion form (no fork required), or fork the repository and add one line under an existing README category.
2. A normal PR must change README.md only and use the exact title `Add Project Name`.
3. Fill the project URL, exact category, Chitkara affiliation, setup/demo evidence, usefulness, original contribution/verification and AI assistance fields. Tick confirmation. Add exception context only if needed.
4. Catalog validation reports a line number and stable error code; intake triage adds relevant labels and keeps a single updated feedback comment.
5. A maintainer reviews eligibility, safety, original contribution and actual functionality. No bot approval or auto-merge is implied.

## Error codes

| Code | What to fix |
| --- | --- |
| CAT001 / CAT007 | Correct the Contents anchor or synchronize Contents with categories. |
| CAT002 | Follow the one-line Markdown format. |
| CAT003 | Link the public repository homepage, not a file, download or query. |
| CAT004 | Remove the duplicate; edit the existing entry instead. |
| CAT005 | Write an objective 15–240 character sentence with an uppercase start and final period. |
| CAT006 | Restore configured category headings; propose new categories through the form. |
| INT001 | Fill the named missing evidence field. |
| INT002 | Use a supported direct HTTPS repository URL. |
| INT003 | Choose an exact existing category name. |
| INT004 / INT005 | Supply the project name and correctly formatted description. |
| INT006 | Confirm consent, originality and privacy. |
| INT007 | Select a valid, honest AI assistance option. |
| QUALITY001 | Replace template filler with actual facts. |
| QUALITY002 | Replace promotional or absolute claims with evidence. |
| QUALITY003 | Describe specific work or verification. |
| QUALITY004 | Ask the creator to confirm provenance. |
| EX001 / EX002 | Explain archived or inactive project's continued usefulness. |
| EX003 / EX004 | Add useful README documentation or equivalent public evidence. |
| EX005 / EX006 | Provide exception evidence or obtain manual metadata review. |
| PR001 | Submit exactly one new project. |
| PR002 | Do not edit or remove existing entries in a submission PR. |
| PR003 | Change README.md only for a normal addition. |
| PR004 | Match the exact title to the project name: Add Project Name. |
| PR005 / PR006 | Match the URL and category in the body to the README. |
| PR007 | Append the entry to the bottom of its category. |
| PR008 | Keep unrelated README text unchanged. |

## How to fix a flagged submission

The intake comment groups required fixes, exception requests and human-review notes. Each item includes a corrective action; failed submissions also receive guidance for every submission question, with fictional examples where useful. Never copy examples as creator evidence. AI disclosure must be exactly one of the three template choices, and the confirmation section must contain only the checked consent sentence after the creator has actually confirmed it.

For an ordinary project PR, the bot attempts to re-evaluate the current GitHub merge candidate using trusted main validation rules. It reads README files as data from the exact base and merge commit, verifies the merge parents match the PR's current base and head, and reads the changed-file list. It never executes contributor code or reads untrusted workflow artifacts with write permission. For PR004 and PR006 it can show the exact safe title or category; when the merge candidate is unavailable or stale, it explicitly falls back to the read-only CI report rather than guessing. Unknown input and unsafe project names are not echoed into comments.

To correct the PR, edit its description via the pencil icon and edit README.md in the PR branch. If a maintainer created the PR and the original submitter cannot edit it, reply with actual field answers in a comment; a maintainer can transfer them. The bot does not attest for contributors, change PR descriptions, approve a project or automatically merge it. Existing feedback is updated in place after CI or a manual intake recheck. Check `node scripts/intake-feedback.test.cjs` for regression examples.

## Refresh open submissions

Every main-branch push and a daily scheduled run refreshes open PR intake against the current merge candidate. Use the manual intake workflow with `all` to refresh every open PR, a number for one PR, or leave it blank to sync labels. Conflicting branches receive PR010 with resolution steps. If GitHub has not calculated a fresh merge candidate yet, the bot reports that limitation rather than inventing errors; the next refresh retries it. A refresh is a trusted data-only review, not a replacement for fresh successful full CI. Each PR is re-fetched, closed or unrelated PRs are skipped, and a failure on one PR does not prevent the rest from being checked.

## Maintainer operations

- `catalog-validation`: read-only PR validation and offline regression fixtures and mock-API tests of the triage lifecycle.
- `intake-triage`: trusted main checkout, managed labels and a single intake feedback comment; no submitted code execution.
- `awesome-lint`: existing strict Awesome Markdown lint.
- `link-check`: existing link checker.
- `stale`: inactivity reminders with exemptions for active review.
- `delete-merged-branch`: guarded same-repository branch cleanup.

Run the intake-triage workflow manually to sync the managed labels. It never deletes unrelated repository labels. The statuses and quality signals are advisory, not eligibility or AI-authorship decisions. The exception label cannot bypass CI. Record the maintainer's decision and evidence before merging. A GitHub API error is not proof that a project is malicious.

To add a category, update README Contents and headings, .github/categories.json, .github/labels.json, the suggestion form and the guide in one maintenance PR. Run the offline tests before merging. Test fixtures use fictional sample names only within the test script, never as public catalog entries.

## Real repository dry run

Public metadata and README lengths fetched on 2026-12-04 IST. These repositories are test inputs only, not submissions or recommendations. No source code was executed. Run `node scripts/real-repositories.test.cjs` to replay the checks.

| Repository | Expected result |
| --- | --- |
| [smresponsibilities/diypets](https://github.com/smresponsibilities/diypets) | No metadata exception; human review still required. |
| [atom/atom](https://github.com/atom/atom) | EX001 |
| [octocat/Hello-World](https://github.com/octocat/Hello-World) | EX002, EX004 |
| [microsoft/vscode](https://github.com/microsoft/vscode) | No metadata exception; human review still required. |

## Ten-scenario regression replay

Ten additional real repository metadata snapshots drive isolated PR and issue-form scenarios. The scenarios include archived and inactive repositories, duplicates, missing evidence, mismatched category, unchecked consent, vague evidence, file URLs and alternate README formats. Form answers are synthetic, never public submissions. Run `node scripts/ten-repository-dry-runs.test.cjs` locally. CI runs the focused suites and a bounded ten-cycle replay; the independent discovery workflow explores broader contributor scenarios. These tests do not establish real application functionality or creator affiliation.

## Regression isolation and PR feedback

Repository dry runs generate independent catalogs with 0, 1 and 5 entries per category. Catalog growth tests also cover 20 entries in every category, existing duplicates, removals, reordering, hidden entries and malicious URL syntax. The candidate README is validated separately, never reused as a synthetic fixture. PR intake runs after the read-only catalog workflow completes, fetching the current PR through the API and ignoring stale or unrelated runs. No PR artifacts or PR code are executed with write permissions. Maintainers can manually rerun intake with a PR number. `CAT008` identifies hidden catalog content.

## Stress checks

The former 100-cycle regression job remains retired. Catalog CI now runs a bounded ten-cycle replay of seven suites, plus real Git concurrency and branch cleanup safety audits. The independent discovery audit explores 100 challenge definitions across ten contributor contexts. Synthetic fixtures never become directory entries. Duplicate suggestions now receive CAT004 against the trusted main README; failed PR validation receives PR009, duplicate form headings INT008, and markup or secondary links in entries CAT009. The bot's labels are advisory, not permission to merge.

## Contributor discovery audit

Run `node scripts/discovery-audit.cjs` for 1,000 isolated scenario executions (100 challenge definitions crossed with ten persona/category contexts). The separate contributor-discovery workflow preserves scenarios, outcomes, defects and group totals as an Actions artifact. Ordinary catalog CI runs focused tests plus the bounded ten-cycle regression replay. Discovery tests exercise the actual validator and intake/router code with mocked APIs. They do not establish real affiliation, originality, browser usability or live branch deletion. See docs/audits/discovery-method.md.

## Further discovery rounds

Round 2 challenges evidence formatting, trusted-base checks and stale/concurrent submissions across the contributor personas. Round 3 extracts the actual cleanup shell from its workflow and executes it with real local Git refs and mocked GitHub API responses, including a competing ref update. The trusted-base check reads the candidate as data; it does not prevent a contributor from modifying a workflow definition, so review/branch protection remain necessary. No live branch is deleted by the audit.

Round 4 creates disposable Git repositories, starts two independently valid contributor branches, merges one and exercises three outcomes for the second: distinct nonconflicting projects, a clean Git merge containing a logical duplicate, and a same-category merge conflict resolved by appending the second entry. Actual Git operations are local only; the trusted validator decides logical validity independently of Git's merge status.

## Round 5: structure and trust boundaries

Run `node scripts/discovery-round5.cjs` for 100 new challenge definitions across ten contributor contexts. This covers 200 Markdown structure cases, 250 repository identity cases, 250 form cases, 150 combined metadata and quality cases, and 150 workflow event cases. CAT011 detects repeated or misplaced reserved headings; INT009 detects unfinished markup in submissions. The trusted check also validates catalog structure for maintenance PRs with other changed files. No live issues, branches or external projects are modified by the audit.

## Catalog health and editorial review

The `catalog-health` workflow is read-only, runs on a weekly schedule and can be dispatched manually. It checks existing GitHub entries against public repository metadata, reports missing or redirected repositories, archived or inactive projects and access failures, and leaves the decision to maintainers. Non-GitHub entries are listed for manual review. It never opens issues, deletes entries or executes listed code. Review the report in Actions and use the [maintainer checklist](maintainer-review.md). Awesome lint is version-pinned at 2.3.0; the link checker now includes the living troubleshooting and review guides (historical CI artifact links may expire, so old audit reports are not included in that recurring scan).

## CI regression replay and API recovery

Run these additional offline audits from the repository root:

```sh
node scripts/git-concurrency-audit.cjs /tmp/catalog-concurrency
node scripts/git-safety-audit.cjs /tmp/catalog-git-safety
node scripts/regression-repeat.cjs 10
node scripts/triage.test.cjs
```

Catalog CI now includes these Git audits and ten seeded cycles. The verified run 49396359613 passed 30/30 concurrency cases, 8/8 cleanup safety cases, ten regression cycles and seven additional API-failure/recovery scenarios. These are fixture results, not live branch or contributor approvals.

HTTP 401 requires integration authorization review; 403/429 requires access or rate-limit review; 500/503 requires retry or manual review. A genuine 404 prompts public-access correction. Temporary failures must not be presented as eligibility rejection or approval. Recovery updates the existing managed feedback comment without duplicating it. The bot never asks contributors for credentials.
