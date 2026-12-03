# Contributing to Awesome Chitkara Projects

Share a project that another Chitkara student could actually use, study or build upon. No minimum stars, prior open-source experience, or polished production deployment is required.

This independent list welcomes students, alumni and faculty from both campuses and all batches. Please follow the [Code of Conduct](code-of-conduct.md).

## Add your project

1. Check the [current list](README.md) for duplicates.
2. Fork the repository and open README.md for editing. On GitHub, the pencil icon lets you propose an edit without installing Git.
3. Add one line at the bottom of the best matching category:

   ```markdown
   - [Project Name](https://github.com/student/project) - Objective description of what the project does.
   ```

4. Open a pull request titled `Add Project Name`. Complete the template with your affiliation, setup/demo evidence, and why the project is useful.
5. Respond to review feedback on the same pull request.

Not ready to open a pull request? Use the [project suggestion form](https://github.com/smresponsibilities/awesome-chitkara-projects/issues/new?template=project-suggestion.md). A maintainer can help you with the first contribution. Suggesting someone else's work requires their knowledge and consent.

## Categories

Use an existing section where possible. If the appropriate category is not yet in the README, propose it in the same PR and update the contents links. Empty categories are intentionally kept out of the public index.

| Category | Examples of suitable work |
| --- | --- |
| Web Apps | Full-stack applications, web platforms |
| Mobile Apps | Android, iOS, cross-platform apps |
| Desktop Apps & Tools | Native apps, utilities, accessibility tools |
| Cloud & DevOps | Deployment tools, infrastructure, automation |
| AI & Machine Learning | Models, applied AI systems, ML tooling |
| Blockchain & Web3 | Smart contracts and decentralized applications |
| Data Science & Analytics | Data pipelines, visualizations, reproducible analysis |
| Cybersecurity | Defensive tools and safe educational resources |
| IoT & Hardware | Embedded systems, robotics, hardware prototypes |
| Games | Playable games and game tooling |
| Dev Tools & Libraries | SDKs, CLIs, reusable libraries |
| Design Systems & UI | UI kits and component libraries |
| Open Source & Tooling | Community tools not covered elsewhere |
| Hackathon Winners | Projects with documented awards, if this is the best fit |
| Research & Academic | Reproducible research software and academic projects |

List each project once, under its primary purpose. If the project won an award, include public evidence in the PR rather than duplicating the entry.

## Eligibility and quality

- **Affiliation:** At least one creator is a current or former Chitkara student or faculty member. State campus and batch/year if comfortable, with a public source or creator attestation. Do not post ID cards, roll numbers, private emails or other sensitive information.
- **Public source:** The linked repository must contain the actual project, not just a landing page, an empty scaffold, or a binary.
- **Original contribution:** Tutorial clones, unchanged forks and unreviewed AI-generated submissions are not eligible. AI-assisted work is welcome if the author understands it, owns their contribution and can demonstrate functionality.
- **Usable or reproducible:** The README explains the project and how to install, run or reproduce it. A working prototype is fine if its limitations are documented.
- **Maintained or complete:** Meaningful activity within the past 12 months, or evidence that the project is complete and still usable. Archived or broken projects are not normally eligible.
- **License:** An explicit source license is encouraged. A public repository without a license may be listed, but readers must not assume they have permission to reuse its code.

Entries must have a direct repository link, a concise objective description beginning with a capital letter and ending with a period, and no marketing claims. Do not use referral links, star counts or unsupported benchmark claims.

## Review and maintenance

One project per ordinary submission PR. Maintainers may group housekeeping changes or initial catalog setup in a separate clearly labeled PR. Maintainer-owned projects follow the same eligibility and evidence requirements as all other projects; invite independent review of these entries.

Maintainers check the repository, affiliation, setup instructions, entry format and duplicate links. Reviewers should be able to explain what makes each project worth recommending, rather than accepting every eligible repository. Running the project is preferred where practical; a documented public demo or release can support the review. Automated checks cover formatting and links, not affiliation, originality or runtime correctness.

- Run `npx --yes awesome-lint README.md` locally if you have Node.js installed.
- GitHub Actions runs awesome-lint on pushes to main and pull requests.
- The link checker runs on pull requests, Markdown changes to main and a weekly schedule. Transient outages require human review before removing an entry.

New entries normally receive a 48-hour review window; allow several days for a response. Maintenance fixes can be handled sooner. If a project becomes unavailable or an author wants it removed, open an issue or a removal PR. A complete, usable project is not removed simply because it has no recent commits.

## Maintainer baseline

Follow the [Awesome manifesto](https://github.com/sindresorhus/awesome/blob/main/awesome.md) and [list guidelines](https://github.com/sindresorhus/awesome/blob/main/pull_request_template.md): keep the scope concise, the contents first, entry descriptions consistent, the unmodified Awesome badge visible, and the index manually curated. Keep empty sections, CI badges and promotional claims out of the README.

Before considering upstream inclusion, build a genuinely community-curated list with independent human review, check for existing lists, allow at least 30 days from the initial public launch, and satisfy the upstream requirements in full. A passing lint check alone does not establish eligibility or endorsement.

## After your project is listed

Share the link with collaborators. You may optionally add this badge to your own README:

```markdown
[![Mentioned in Awesome Chitkara Projects](https://awesome.re/mentioned-badge.svg)](https://github.com/smresponsibilities/awesome-chitkara-projects)
```

The list is licensed under [CC0 1.0](LICENSE); individual projects and third-party trademarks retain their own rights. The Chitkara University logo identifies the community and does not imply endorsement.
