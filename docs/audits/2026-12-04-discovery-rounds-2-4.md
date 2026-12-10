# Discovery rounds 2–4 — 2026-12-04 IST

Verified [GitHub Actions run 47200648244](https://github.com/smresponsibilities/awesome-chitkara-projects/actions/runs/47200648244) at commit `cc0dc17ede189da7571016562b6f229356a79621`.

| Round | Passed |
| --- | ---: |
| Original contributor discovery | 1000/1000 |
| Evidence, trusted validation and concurrent submission states | 240/240 |
| Local Git branch cleanup and competing ref update | 8/8 |
| Local Git concurrent merges, logical duplicates and conflict resolution | 30/30 |
| Total | 1278/1278 |

[Scenario and outcome artifact](https://github.com/smresponsibilities/awesome-chitkara-projects/actions/runs/47200648244/artifacts/15773395761). The artifact contains the original scenario outcomes, round 2 JSONL, cleanup results and concurrent merge results; artifacts expire.

## Findings addressed

- Reject decoration-only and invisible placeholder answers, including invisible project names.
- Do not count indented, quoted or fenced checkboxes as affirmative consent. Permit genuine code examples in evidence fields without treating fenced repository URLs as form answers.
- Recognize project PRs by their submission fields as well as title, and recognize suggestions whose title was edited after labeling.
- Independently evaluate project additions using base-revision rules, not candidate modules; reject category edits and unrelated files in project PRs.
- Real Git tests exercise branch protection decisions (mock API), current-tip checks and an actual competing ref update. A stale force-with-lease deletion fails.
- Two branches can be independently valid but become logically incompatible after the first merge. Clean Git merges with duplicate entries are rejected; distinct cross-category merges and explicit same-category conflict resolutions pass.

The new tests passed after inspection-driven fixes; no claim is made that every defect was first reproduced in a failing CI run.

## Scope and unresolved gaps

The 240 round-two executions use 24 challenges across ten contributor contexts; they are not 240 independent human journeys. Rounds 3 and 4 use actual Git in disposable local repositories, but not real GitHub merges or permissions. The cleanup API responses are mocked. The trusted check does not enforce immutable workflow definitions or branch protection; these require repository governance. Human affiliation, originality, mobile rendering, external-fork permissions and cross-host identity remain unverified. No public test project or fake contributor was created. The audit does not delete live branches.
