# UK job leads for AI agents

**[Browse today’s job leads](JOBS.md)** · [Check the latest run](https://github.com/scorpFi/job-leads/actions/workflows/daily.yml) · [Download the data](https://raw.githubusercontent.com/scorpFi/job-leads/main/daily.json)

GitHub checks public job boards every day for possible UK graduate and early-career opportunities. Open the list in your browser. No account, installation or personal schedule is needed to read it.

## Why use this?

A graduate programme can open while you’re busy checking other companies. Start with the latest leads, sorted by when we first found them. Then use the wider directory to investigate employers the daily scan doesn’t cover.

## What do you get?

| Resource | What it helps you do |
| --- | --- |
| [Daily shortlist](JOBS.md) | See job titles, locations, employer links and first-seen dates. Check the date at the top before relying on the list. |
| [871 employers](companies.json) | Find companies by sector or role, including UK graduate schemes, specialist firms and international employers. |
| [84 role leads at 79 companies](leads.json) | Identify a team or job title to research. At Tussell, for example, you could look for the research manager or founder. |
| [Agent instructions](AGENTS.md) | Ask your agent to verify openings on official sites, flag missing information and keep a record of each check. |
| [Local search tool](jobs.mjs) | See which employers are next and keep your search history on your computer. |

## How does it work?

1. GitHub Actions starts a scan each day at **06:17 UTC**. The actual start can be delayed.
2. The scanner reads the configured public feeds and looks for UK locations and titles such as graduate, analyst, intern and apprentice.
3. It groups matches by employer, removes duplicate links and publishes [the shortlist](JOBS.md) and [machine-readable results](daily.json). It never submits an application.
4. You check the official listing for the deadline, start date, work eligibility and whether applications are still open.

## Now what? Open the shortlist

**[Find a role in the latest results](JOBS.md)**. Use Ctrl+F or Cmd+F to look for your city or a role. You can stop there.

### Optional personalised search

**Open a coding agent that can use a terminal and browse the web.** Paste the prompt below, changing Manchester, audit and the start date to suit you. You’ll need Git and Node.js 22 or newer. The directory itself needs no API key or extra packages.

> Clone https://github.com/scorpFi/job-leads.git into a new folder, or use the existing job-leads folder if you already have it. Read AGENTS.md and run `node jobs.mjs validate`. First run `node jobs.mjs live audit --json` and verify promising matches. Then check the next ten employers matching “audit” for entry-level roles in Manchester starting from September 2027. Give me up to three verified openings with official links, deadlines, start dates and eligibility. List every employer checked and save each result locally. Keep unverified leads separate. Do not apply or contact anyone.

For your next search, open the same folder and ask **“Check the next ten using the same criteria.”** Repeat your criteria if you start a new chat. The log remembers employer checks across searches, even when you change roles or cities.

<details>
<summary>Prefer to run the commands yourself?</summary>

### 1. Get the directory once

```sh
git clone https://github.com/scorpFi/job-leads.git
cd job-leads
node jobs.mjs validate
```

### 2. Choose employers to check

```sh
node jobs.mjs live analyst --limit 10
node jobs.mjs search "data analyst" --limit 5
node jobs.mjs search tussell --leads --json
node jobs.mjs next audit --limit 10
```

Search matches all words across the name, ID, sector, suggested roles, source and leads. Omit the keyword to browse all employers. These commands work offline. Open the employer’s website to verify vacancies.

### 3. Save what you found

Run `node jobs.mjs record COMPANY_ID RESULT PUBLIC_HTTPS_URL`. Use the company ID shown in brackets, one result below and the public link you checked.

| Result | When to use it |
| --- | --- |
| `open` | You confirmed a relevant vacancy on an official listing. |
| `none` | You checked the jobs board and found no match. |
| `uncertain` | You could not confirm the position or its availability. |

Each check adds a dated entry to `.local/checks.jsonl`. Search shows the latest entry per employer. Git ignores this file. Keep personal details and sign-in links out of it.

### 4. Continue later

```sh
git pull --ff-only
node jobs.mjs next audit --limit 10
```

</details>

## How the directory stays up to date

GitHub refreshes the public page. If you use a clone, run `git pull --ff-only` to get the latest snapshot. Your local log stays private. Changes to employer identities and suggested contacts still go through review.

### Daily coverage

[boards.json](boards.json) maps company IDs to providers and board identifiers. Only mapped employers are scanned. [daily.json](daily.json) contains a dated record per feed, including the company ID, status, last successful check and matching jobs. The search tool joins these records to the directory. Treat all matches as leads. Some board mappings are based on employer names and may need correction.

- **Scope.** Title and location filters can miss roles or include unsuitable ones. Remote roles without a clear UK location may be missed. Workday checks the first 20 results and SmartRecruiters the first 100. A partial feed covers only part of the board.
- **Dates.** First seen means the first observation in the current sequence of scans. A returning vacancy can get a new date. Removal from the list does not prove closure.
- **Failures.** Unavailable feeds retain previous results in the JSON for reference. Exclude them from current searches. If fewer than a quarter of feeds respond successfully, the previous snapshot stays online. Check its date.
- **Privacy.** The shared scan uses public job information only. It does not collect personal contact details, read your research history or send messages.

Board mappings adapted from the [Career Ops employer registry](https://github.com/career-ops-hq/career-ops/tree/main/employers) by the career-ops contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Entries were selected, matched to this directory and reformatted.

The starting map is dated 2 December 2026. It includes 236 UK entries, 425 programme references from [Trackr](https://app.the-trackr.com/) and 210 online or specialist employers. Trackr links are discovery references and may require sign-in. Search the employer directly if a link is unavailable. Specialist role suggestions are broad sector examples. Location, hiring status and eligibility are unverified. A null `checked` means the link has not been independently checked for this directory.

## Contribute a correction

1. Edit the relevant JSON record on a branch. Keep existing IDs stable. For a new employer use a unique lowercase slug, set source to `community` and link the employer's careers page. Preserve the original source group when correcting a URL.
2. Set `checked` to the UTC date (YYYY-MM-DD) only after confirming the destination belongs to the employer or its authorised jobs board. Include a public evidence link in the pull request. For a lead, add only a company ID and a role.
3. Run `node test.mjs` and review `git diff`. Submit changes for review. Never contribute personal notes, named contacts, application records, CVs or copied job descriptions.

Validation checks structure, links and duplicates offline. Reviewers still need to check the sources and screen for personal information.
