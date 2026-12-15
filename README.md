# UK job leads for AI agents

Give your agent **871 employers** to research. Ask it to check ten at a time, show you live vacancies and remember where it stopped.

## Why use this?

Imagine you checked ten companies for graduate audit jobs on Monday. On Tuesday, you want your agent to check the next ten. Without a record of Monday’s search, it might spend the morning going back over the same careers pages.

This directory gives your agent a list to work through. It checks new employers first and comes back to older results once it has worked through the list. That matters because a role that was open last week may have closed today.

## What do you get?

| Resource | What it helps you do |
| --- | --- |
| [871 employers](companies.json) | Find companies by sector or role, including UK graduate schemes, specialist firms and international employers. |
| [84 role leads at 79 companies](leads.json) | Identify a team or job title to research. At Tussell, for example, you could look for the research manager or founder. |
| [Agent instructions](AGENTS.md) | Ask your agent to verify openings on official sites, flag missing information and keep a record of each check. |
| [Local search tool](jobs.mjs) | See which employers are next and keep your search history on your computer. |

The directory provides starting points. **Your agent needs web access to confirm which jobs are open.** A role lead does not mean someone is currently hiring.

## How does it work?

1. **You set the criteria.** Tell your agent the role, location, experience level and earliest start date.
2. **The agent picks a batch.** For example, it searches for “audit” and picks ten employers, starting with those you have yet to check. It verifies location and start date on the live listings.
3. **It checks the evidence.** It visits each employer’s careers site or authorised job board. It records whether it found a relevant opening, found no match or could not verify the result.
4. **You get a shortlist.** Each confirmed match should include an official link, deadline, start date and eligibility requirements. Missing details should say “unknown”. The agent saves progress locally without applying or messaging anyone.

## Now what? Run your first search

**Open a coding agent that can use a terminal and browse the web.** Paste the prompt below, changing Manchester, audit and the start date to suit you. You’ll need Git and Node.js 22 or newer. The directory itself needs no API key or extra packages.

> Clone https://github.com/scorpFi/job-leads.git into a new folder, or use the existing job-leads folder if you already have it. Read AGENTS.md and run `node jobs.mjs validate`. Check the next ten employers matching “audit” for entry-level roles in Manchester starting from September 2027. Give me up to three verified openings with official links, deadlines, start dates and eligibility. List every employer checked and save each result locally. Keep unverified leads separate. Do not apply or contact anyone.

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

Contributors submit corrections on GitHub. Run `git pull --ff-only` in a clean clone to receive merged updates while keeping your local history. To repeat the research automatically, schedule the prompt in your own agent using the same folder. GitHub checks the files for errors, but it does not monitor vacancies.

The starting map is dated 2 December 2026. It includes 236 UK entries, 425 programme references from [Trackr](https://app.the-trackr.com/) and 210 online or specialist employers. Trackr links are discovery references and may require sign-in. Search the employer directly if a link is unavailable. Specialist role suggestions are broad sector examples. Location, hiring status and eligibility are unverified. A null `checked` means the link has not been independently checked for this directory.

## Contribute a correction

1. Edit the relevant JSON record on a branch. Keep existing IDs stable. For a new employer use a unique lowercase slug, set source to `community` and link the employer's careers page. Preserve the original source group when correcting a URL.
2. Set `checked` to the UTC date (YYYY-MM-DD) only after confirming the destination belongs to the employer or its authorised jobs board. Include a public evidence link in the pull request. For a lead, add only a company ID and a role.
3. Run `node test.mjs` and review `git diff`. Submit changes for review. Never contribute personal notes, named contacts, application records, CVs or copied job descriptions.

Validation checks structure, links and duplicates offline. Reviewers still need to check the sources and screen for personal information.
