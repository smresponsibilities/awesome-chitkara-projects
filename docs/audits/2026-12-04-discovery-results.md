# Contributor discovery audit — 2026-12-04 IST

## Verified result

GitHub Actions run [47199519729](https://github.com/smresponsibilities/awesome-chitkara-projects/actions/runs/47199519729) at commit `2c0af0b6e8e98e2ddfd560c35fb38231fb40bcd6` completed successfully: **1,000/1,000 scenario assertions passed**. The evidence artifact [15772715101](https://github.com/smresponsibilities/awesome-chitkara-projects/actions/runs/47199519729/artifacts/15772715101) was uploaded successfully; SHA-256 of the uploaded ZIP: `912dc6c02d681857a1b3a475d1693c3d1e922fabe34ceff54d8b78d87d2dd930`. GitHub artifacts expire under repository retention policy.

| Area | Passed |
| --- | ---: |
| First-time contributor | 100 |
| Eligibility | 100 |
| Documentation | 100 |
| Quality | 100 |
| Adversarial inputs | 150 |
| Exceptions | 100 |
| Duplicates | 100 |
| Recovery | 100 |
| Maintenance | 100 |
| Mobile-style input | 50 |
| Total | 1000 |

## Findings from inspection and fixes made before the run

- A fenced setup command could be discarded as missing evidence; preserve fenced field contents except confirmation.
- Decorated placeholders such as **TBD** could satisfy required fields; strip decoration before checking placeholders.
- Whitespace-only project names could be accepted; reject with CAT010.
- A manual intake rerun without successful validation could receive a complete status; require manual review.
- A renamed repository could evade a simple suggestion duplicate check; check the canonical GitHub full name against the trusted catalog.
- An unreadable README could receive an intake-complete status; require documentation review.

These were inspection findings, not failures observed in the final run. The final artifact records zero failed assertions. Existing focused catalog validation, lint, links and intake sync also passed for this commit.

## Remaining review work

- Real external-fork and issue-submission permission paths; browser and mobile rendering; real concurrent merge races.
- Actual merged-branch deletion, including changed-tip and protected-branch behavior, in a controlled live repository.
- Cross-host mirrors and historical aliases when both the existing and proposed URL redirect; human evidence of originality, university affiliation, working software and truthful claims.
- Read-only PR CI may be edited by a contributor; maintainer review and trusted branch protection are required. The intake bot is advisory and must never merge a submission.

This is an executable simulation of 100 challenges in ten category/persona contexts, not 1,000 independently authored human journeys. No synthetic project or contributor was added to the public directory. No third-party code was executed. No claim of defect-free software is made.
