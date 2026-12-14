# Review a submission

The directory exists to help readers find projects worth studying, using or building on. Passing an automated check is not an acceptance decision.

## Review checklist

Use this checklist as a review comment, not as another mandatory contributor form.

- [ ] The project is not already listed or the subject of an existing submission. Search open and closed issues and PRs by name and URL; check renamed repositories and forks where relevant.
- [ ] At least one creator has a genuine Chitkara affiliation, and the creator consents to inclusion. Check public evidence or ask for an attestation; never request student IDs or private documents.
- [ ] The source or design files contain a meaningful contribution. If related to an existing project, identify what is different. Reject empty scaffolds, copied work and invented features.
- [ ] There is a specific reason another reader would benefit. Verify a feature against source, documentation or a public demonstration. Record what was actually tested and what was not.
- [ ] Setup or reproduction is documented. For hardware, look for schematics, parts, CAD or assembly notes; for research, look for methods, inputs and reproducibility limitations.
- [ ] License and maintenance status are understood. Public source is not necessarily open source. A no-license or unusual-documentation case requires explicit review.
- [ ] The category matches the project's primary purpose, the name is accurate, and the one-line description is factual and readable.
- [ ] Current-head CI and the current base are checked. For a project addition, verify that only README.md changes. Review workflow changes independently; candidate-controlled CI is not an authority.
- [ ] A human reviewer has checked the evidence and disclosure. AI assistance is not authorship proof or a substitute for review. Maintainer-owned entries should receive independent review.

## Split a multi-project submission

Prefer asking the original contributor to open one PR per project from their own fork, so they retain ownership and can edit each description. If they agree to a maintainer-created split, create one draft per project, link the original PR, credit and @mention the original submitter in each replacement PR, and preserve the submitted evidence without inventing individual attestations.

Assign the original submitter to each replacement PR if GitHub permits it, and verify the assignment. If they cannot be assigned, @mention them in a conversation comment requesting missing information. Assignment, review requests and mentions do not grant description-editing rights; do not grant repository write access merely to enable editing. Accept corrections and confirmations in comments and have a maintainer update the description, preserving the original contributor's statements and links. The submitter is not an independent reviewer of their own work.

For maintainer-created replacement commits, credit the original submitter using a `Co-authored-by: Name <email>` trailer, with their GitHub-linked commit identity obtained from the original contribution or supplied by the contributor. Do not guess an identity or expose private contact details. Verify the trailer on each replacement commit and preserve it in the final squash-merge commit message (or use a merge method that retains the original commit). An @mention or assignment alone is not Git authorship credit. After merging, verify the attribution on the default branch; GitHub contribution statistics may take time to update.

Link all replacements in the original PR before closing it as superseded. Do not merge a replacement until the individual consent, affiliation, disclosure and review requirements are satisfied.

## Record a decision

Leave a short comment recording the decision (accept, request changes, exception, decline or defer), the specific evidence consulted, what was actually verified, and any limits or follow-up. For an exception, name the policy, the reason it is warranted and its scope. Do not waive consent, affiliation, originality, safety, public access or duplicate checks. Do not publish private information.

A completed project may be worth keeping despite inactivity; an archived project is normally unsuitable for the active index. If a historical project merits preservation, propose a separate historical Markdown record through a maintenance PR. Keep historical material out of the active Awesome list.

## Periodic curation

Open the latest catalog-health run in [Actions](https://github.com/smresponsibilities/awesome-chitkara-projects/actions). Review unavailable and redirected links, archived sources, inactivity, unclear licenses and transient errors. Recheck temporary API failures before removing anything. Use the [removal/correction form](https://github.com/smresponsibilities/awesome-chitkara-projects/issues/new?template=remove-entry.yml) for ordinary corrections. For urgent abuse, follow the [security policy](../SECURITY.md).

Keep only categories that serve readers when the list matures. The 41 launch placeholders are intentional and must not be populated with examples or fake entries. Revisit empty or overlapping categories before applying for upstream Awesome inclusion.

## Merge safety and live acceptance

Before merging, verify the exact current head, base and successful catalog-validation, awesome-lint and link-check runs. Configure main branch protection to require pull requests, current required checks and up-to-date branches, and to prevent force pushes and deletion. Verify the actual settings; green checks alone do not enforce them. Do not require a new check until it is operational. Choose reviewer requirements appropriate to the maintainer team. Owner approval remains required; do not merge a catalog submission solely because the bot reports intake complete.

After initial infrastructure changes land, verify main CI and use a separately approved disposable contributor PR to exercise the live trusted intake workflow. Local fixture results do not establish live GitHub delivery, branch deletion or protection behavior.
