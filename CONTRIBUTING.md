# Contributing to Awesome Chitkara Projects

Share a project that another Chitkara student could actually use, study or build upon. No minimum stars, prior open-source experience, or polished production deployment is required.

This independent list welcomes students, alumni and faculty from both campuses and all batches. Please follow the [Code of Conduct](code-of-conduct.md).

## Add your project

1. Search the [current list](README.md), [previous suggestions and discussions in issues](https://github.com/smresponsibilities/awesome-chitkara-projects/issues?q=is%3Aissue), and [open and closed pull requests](https://github.com/smresponsibilities/awesome-chitkara-projects/pulls?q=is%3Apr). Search by project name and repository URL; update an existing submission rather than opening another.
2. [Open README.md in GitHub's editor](https://github.com/smresponsibilities/awesome-chitkara-projects/edit/main/README.md). If you do not have write access, GitHub will offer to create a fork. You do not need to install Git.
3. Add one line at the bottom of the best matching category. For a normal project PR, change only README.md:

   ```markdown
   - [Project Name](https://github.com/student/project) - Objective description of what the project does.
   ```

4. Open a pull request titled `Add Project Name`. Complete the template with affiliation, setup/demo evidence, usefulness, original contribution and AI assistance. Review the preview before submitting.
5. Respond to review feedback on the same pull request.

Not ready to open a pull request? Use the [project suggestion form](https://github.com/smresponsibilities/awesome-chitkara-projects/issues/new?template=project-suggestion.yml). A maintainer can help you with the first contribution. Suggesting someone else's work requires their knowledge and consent.

## Categories

Use an existing section where possible. If the appropriate category is not yet in the README, use the [category request form](https://github.com/smresponsibilities/awesome-chitkara-projects/issues/new?template=category-request.yml) before submitting. Maintainers synchronize the category registry, issue form and Contents. Empty categories are intentional placeholders during the community launch; do not add fictional examples as entries.

| Category | Examples of suitable work |
| --- | --- |
| Web Apps | Full-stack websites, web platforms and progressive web apps |
| Mobile Apps | Android, iOS and cross-platform applications |
| Desktop Apps & Tools | Native apps, system utilities and accessibility tools |
| Backend & APIs | Server-side services, API platforms and distributed systems |
| Cloud & DevOps | Deployment, infrastructure, containers and automation |
| AI & Machine Learning | Applied AI, classical machine learning and model training |
| Generative AI & Agents | LLM applications, RAG, autonomous agents and MCP tools |
| Computer Vision | Image processing, detection, segmentation and visual recognition |
| Natural Language Processing | Language understanding, translation and text processing |
| Data Science & Analytics | Statistical analysis, visualizations and reproducible notebooks |
| Data Engineering & Databases | Data pipelines, storage engines, ETL and database tools |
| Cybersecurity & Privacy | Defensive security, cryptography and privacy-preserving tools |
| Blockchain & Web3 | Smart contracts, decentralized apps and blockchain systems |
| Networking & Communications | Network tools, protocols and communication systems |
| Operating Systems & Systems Programming | Operating systems, runtimes, low-level tooling and compilers |
| Dev Tools & Libraries | SDKs, CLIs, testing tools and reusable libraries |
| Open Source & Tooling | Community infrastructure and open-source utilities not covered elsewhere |
| IoT & Hardware | Connected devices, sensors, hardware prototypes and home automation |
| Embedded Systems & Electronics | Microcontrollers, circuits, firmware and PCB designs |
| Robotics & Automation | Autonomous robots, control systems and industrial automation |
| Mechanical & Automotive Engineering | CAD, manufacturing, vehicle systems and engineering simulations |
| Civil Engineering & Architecture | Structural designs, construction tools and architectural prototypes |
| Energy & Sustainability | Renewable energy, climate, waste and environmental projects |
| Agriculture & Food Technology | Agritech, precision farming and food technology |
| Biotechnology & Life Sciences | Bioinformatics, reproducible biological research and lab tools |
| Healthcare & Assistive Technology | Health informatics, assistive devices and documented healthcare research |
| Pharmacy & Pharmaceutical Research | Drug research, pharmaceutical informatics and reproducible simulations |
| Games | Playable games, engines and game development tools |
| AR VR & XR | Augmented, virtual and mixed-reality applications |
| Computer Graphics & Animation | Rendering, 3D models, animation and creative coding |
| Design Systems & UI | UI kits, design systems and reusable interface components |
| Media & Creative Technology | Digital art, audio, film, interactive media and creative tools |
| Education & EdTech | Learning tools, educational simulations and classroom technology |
| Campus & Community | Campus utilities, student resources and civic technology |
| Business & Entrepreneurship | Business tools, entrepreneurship prototypes and operational systems |
| Finance & FinTech | Financial analysis tools, accounting and payment software |
| E-commerce & Retail | Storefronts, inventory tools and retail systems |
| Hospitality & Tourism | Hospitality tools, travel systems and service innovation |
| Social Impact & Accessibility | Inclusive technology and community-focused projects |
| Hackathon Winners | Projects with publicly documented awards when no technical category fits better |
| Research & Academic | Reproducible research, academic projects and documented technical experiments |

List each project once, under its primary purpose. When categories overlap, prefer the reader's reason for using it: a mobile classroom tool belongs in Education & EdTech if teaching is the central contribution; a general-purpose Android library belongs in Dev Tools & Libraries. Use Hackathon Winners only when an award is documented and no more specific category fits. If the project won an award, include public evidence in the PR rather than duplicating the entry.

## Eligibility and quality

- **Affiliation:** At least one creator is a current or former Chitkara student or faculty member. State campus and batch/year if comfortable, with a public source or creator attestation. Do not post ID cards, roll numbers, private emails or other sensitive information.
- **Public source:** The linked repository must contain the actual project, such as source code, reproducible research, design files or hardware documentation, not just a landing page, an empty scaffold, or a binary.
- **Original contribution:** Tutorial clones, unchanged forks and unreviewed AI-generated submissions are not eligible. AI-assisted work is welcome if the author understands it, owns their contribution and can demonstrate functionality.
- **Usable or reproducible:** The README explains the project and how to install, run, build or reproduce it. A working prototype is fine if its limitations are documented.
- **Maintained or complete:** Meaningful activity within the past 12 months, or evidence that the project is complete and still usable. Archived projects require an explicit exception review and normally belong in a separate historical record, not the active list. Unusually documented projects need evidence of equivalent public documentation; inaccessible or empty projects must be fixed.
- **License:** An explicit source license is encouraged. A public repository without a license may be listed, but readers must not assume they have permission to reuse its code.

Aim for a short, readable rendered line (roughly 100 characters including project name when practical). Use the actual project name, not a slogan; avoid repeating the name, university affiliation or category in the description. For similar projects or forks, explain the meaningful difference in your submission rather than making comparative marketing claims.

Entries must have a direct repository homepage on GitHub, GitLab, Codeberg or Bitbucket (HTTPS, no file path, query or fragment), a concise objective description of 15–240 characters beginning with a capital letter and ending with a period, and no marketing claims. If hosted elsewhere, use the contribution help form for manual review. Do not use referral links, star counts or unsupported benchmark claims.

## Before you submit

Copy the exact category heading into the PR template. Fill the required fields, including creator affiliation, setup evidence, original contribution and verification, and honest AI assistance disclosure. Tick the confirmation checkbox. Use `Add Project Name` as the exact title, matching the README entry. If you only have a suggestion, the issue form requires the same evidence and an objective one-line description but needs no fork or code edit.

Run `node scripts/catalog.test.cjs` and `node scripts/validate-catalog.cjs` locally (Node.js 22; no dependencies needed). If CI fails, open the catalog-validation run and read its numbered error and suggested fix. See [the submission troubleshooting guide](docs/submission-checks.md) or [request help](https://github.com/smresponsibilities/awesome-chitkara-projects/issues/new?template=contribution-help.yml).

## Keep it genuine

Tell us what the project does, what you built or checked, and how someone can try it. A short, plain description is more useful than a polished pitch. Do not submit a template clone, fabricated benchmark, invented affiliation, copied work, a README that describes nonexistent features, or unreviewed AI-generated code. AI-assisted work is welcome when the creator understands it, checks it, discloses assistance honestly and provides reproducible evidence.

We do not use AI detectors or infer authorship from grammar, vocabulary, language proficiency or writing style. Automated quality flags identify specific filler, unsupported claims or vague evidence for human review, not AI authorship. Replace unsupported claims with facts, not detector-evasion rewrites. Reviewers may ask for a source diff, test, build instructions or explanation of a design decision.

## Exceptions

For an archived or inactive project that still works, or documentation in a wiki, report or release, explain the case in Exception context. The `exception needed` label is a review request, not permission to merge. A maintainer must record the reason, public evidence and scope before merging. Non-GitHub repositories also need manual metadata review. Exceptions cannot waive public accessibility, consent, genuine affiliation, originality, safety, duplicate or entry-format checks. Private, disabled or empty repositories must be fixed first. Never change validation scripts or apply a label to bypass a check.

## Review and maintenance

One project per ordinary submission PR. Maintainers may group housekeeping changes or initial catalog setup in a separate clearly labeled PR. Maintainer-owned projects follow the same eligibility and evidence requirements as all other projects; invite independent review of these entries.

Maintainers check the repository, affiliation, setup instructions, entry format and duplicate links. Reviewers should be able to explain what makes each project worth recommending, rather than accepting every eligible repository. Running the project is preferred where practical; a documented public demo or release can support the review. Automated checks cover formatting, duplicates, PR metadata and links. Intake triage additionally checks public GitHub repository metadata and README availability; other hosts and transient errors receive manual review. Neither automated process proves affiliation, originality, safety or runtime correctness.

- Run `npx --yes awesome-lint@2.3.0 README.md` locally if you have Node.js installed.
- GitHub Actions runs awesome-lint on pushes to main and pull requests.
- The link checker runs on pull requests, Markdown changes to main and a weekly schedule. Transient outages require human review before removing an entry.

New entries normally receive a 48-hour review window; allow several days for a response. Maintenance fixes can be handled sooner. If a project becomes unavailable or an author wants it removed, open an issue or a removal PR. A complete, usable project is not removed simply because it has no recent commits. The scheduled catalog-health report flags stale, inaccessible, archived or redirected repositories for a human decision; it never edits the catalog. See the [maintainer review guide](docs/maintainer-review.md).

## Maintainer baseline

Follow the [Awesome manifesto](https://github.com/sindresorhus/awesome/blob/main/awesome.md) and [list guidelines](https://github.com/sindresorhus/awesome/blob/main/pull_request_template.md): keep the scope concise, the contents first, entry descriptions consistent, the unmodified Awesome badge visible, and the index manually curated. During launch, keep the empty category placeholders requested by the maintainer; reconsider unused sections before upstream submission. Keep CI badges and promotional claims out of the README.

Before considering upstream inclusion, build a genuinely community-curated list with independent human review, check for existing lists, allow at least 30 days from the initial public launch, move any archived exceptions into a separate historical record, and satisfy the upstream requirements in full. Upstream prohibits AI-generated lists and fully AI-generated submissions; this repository's tooling and policy drafts have received AI assistance, so human curation and an honest eligibility assessment are mandatory before any application. Do not claim that this list is accepted or that a passing lint test establishes eligibility. A passing lint check alone does not establish eligibility or endorsement.

## After your project is listed

Share the link with collaborators. You may optionally add this badge to your own README:

```markdown
[![Mentioned in Awesome Chitkara Projects](https://awesome.re/mentioned-badge.svg)](https://github.com/smresponsibilities/awesome-chitkara-projects)
```

The list is licensed under [CC0 1.0](LICENSE); individual projects and third-party trademarks retain their own rights. The Chitkara University logo identifies the community and does not imply endorsement.
