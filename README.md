# UK job leads for AI agents

Give a research agent a list of employers to check, the roles to look for and a way to remember where it stopped. The initial directory covers **871 employers** and **84 role leads at 79 companies**. It focuses on UK graduate and early-career searches, with some international and remote employers.

## Start with a prompt

Clone this repository, open the folder in a coding agent with web access and paste this request. Change the criteria to suit you.

> Follow AGENTS.md. Check the next ten employers matching "audit" for entry-level roles in Manchester starting from September 2027. Return up to three live vacancies with official links, deadlines and eligibility. Show which employers you checked and save the results locally. Flag any relevant recruitment teams separately.

For a recurring search, schedule that prompt in your own agent and reuse the same checkout. For Career Ops, keep this folder beside your private installation and tell the agent to use this directory for discovery and your private profile for fit. Keep private files outside the public data.

## Search without an agent

Use Node.js 22 or newer. No installation of packages, accounts or API keys is required. The commands run offline. Live vacancy verification needs a browser or a web-enabled agent.

```sh
node jobs.mjs validate
node jobs.mjs search "data analyst" --limit 5
node jobs.mjs search tussell --leads --json
node jobs.mjs next audit --limit 10
```

Search matches all words across the name, ID, sector, roles, source and team leads. Omit the keyword to browse everything. The default limit is ten. For example, Tussell has research manager and founder leads. These are roles to investigate, with no claim that either person is recruiting.

After checking an employer, use `node jobs.mjs record COMPANY_ID RESULT PUBLIC_HTTPS_URL`. Replace the three arguments with the ID, one of `open`, `none` or `uncertain`, and a public evidence link. See [the research instructions](AGENTS.md) for how to classify results. Never save sign-in links or tokens.

Each check appends a dated entry to `.local/checks.jsonl`. Search shows the latest entry. The next command puts unchecked employers first, then the oldest checks. Past results can expire. Recheck before applying.

## How updates work

Run `git pull --ff-only` in a clean clone to receive merged changes. Local checks are ignored by Git and stay on that computer. This project has no hosted crawler. It relies on contributors for directory changes and your agent for current vacancy checks.

| File | What it contains |
| --- | --- |
| [companies.json](companies.json) | Stable ID, name, sector, source group, starting URL, suggested roles and last public URL check |
| [leads.json](leads.json) | Company ID and role to research. No personal profiles or contact details |

The starting map is dated 2 December 2026. It includes 236 UK entries, 425 programme references from [Trackr](https://app.the-trackr.com/) and 210 online or specialist employers. Trackr links are discovery references and may require sign-in. Search the employer directly if a link is unavailable. Specialist role suggestions are broad sector examples. Location, hiring status and eligibility are unverified. A null `checked` means the link has not been independently checked for this directory.

## Contribute a correction

1. Edit the relevant JSON record on a branch. Keep existing IDs stable. For a new employer use a unique lowercase slug, set source to `community` and link the employer's careers page. Preserve the original source group when correcting a URL.
2. Set `checked` to the UTC date (YYYY-MM-DD) only after confirming the destination belongs to the employer or its authorised jobs board. Include a public evidence link in the pull request. For a lead, add only a company ID and a role.
3. Run `node test.mjs` and review `git diff`. Submit changes for review. Never contribute personal notes, named contacts, application records, CVs or copied job descriptions.

Validation checks structure, links and duplicates offline. Reviewers still need to check the sources and screen for personal information.
