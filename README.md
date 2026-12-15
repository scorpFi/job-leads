# UK Job Leads

**[Browse jobs](JOBS.md)** · [Hiring teams](CONTACTS.md) · [Latest scan](https://github.com/scorpFi/job-leads/actions/workflows/daily.yml)

I use this to see what’s new without opening the same careers pages every morning. It’s one of my [experiments with AI](https://github.com/scorpFi). A scheduled script checks the job boards.

## Find a job

1. Open the [shortlist](JOBS.md) and search for a role or city.
2. **Added** shows when the job appeared here. **Updated** shows when the list was refreshed. Both use UTC.
3. **Check the employer’s advert.** Jobs can expire, and a [hiring inbox](CONTACTS.md) may only cover one role.

## What gets checked?

GitHub scans [selected boards](boards.json) daily at 06:17 UTC. Each day it also samples up to 80 more boards and adds up to 10 employers with matching UK listings.

Some feeds show only a few results. Failed feeds stay in [the data](daily.json) as `unavailable`. Returning jobs can get a new timestamp.

## Search your own copy

With Git and Node.js 22 or newer, run these commands inside your clone.

```sh
git pull --ff-only
node jobs.mjs live analyst
node jobs.mjs contacts
```

Or ask your agent to follow [AGENTS.md](AGENTS.md) and verify three roles that match your criteria. Your personal checks stay in `.local/`.

[Employers](companies.json) · [Role suggestions](leads.json) · [Shared inboxes](contacts.json) · [Trackr](https://app.the-trackr.com/)

Board mappings adapted from the [Career Ops employer registry](https://github.com/career-ops-hq/career-ops/tree/main/employers) by the career-ops contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
