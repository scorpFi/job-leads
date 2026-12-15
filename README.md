# UK job leads

**[Browse jobs](JOBS.md)** · **[Hiring teams](CONTACTS.md)** · [Latest scan](https://github.com/scorpFi/job-leads/actions/workflows/daily.yml) · [JSON](daily.json)

> I’m not a technician. These are my personal experiments. Leads may be wrong or out of date. Always check the employer’s website.

## Find a job

1. Open the [shortlist](JOBS.md) and search for a role or city.
2. Check **Added** for when the lead entered this list. **Updated** shows when the list was last refreshed. All times are UTC.
3. Follow the employer link to confirm the deadline and eligibility.

GitHub scans [selected boards](boards.json) daily at 06:17 UTC. Coverage varies. Returning jobs can get a new timestamp. Failed feeds stay in the JSON as `unavailable` and are hidden from the shortlist.

Each day the scanner samples up to 80 boards from the Career Ops registry. It adds up to 10 employers with matching UK listings. [Shared inboxes](contacts.json) appear only when an advert invites questions. Check the source for restrictions.

## Use an agent

Open this repo and ask your agent to follow [AGENTS.md](AGENTS.md) and verify three jobs that match your criteria.

With Git and Node.js 22+, run these commands from your clone.

```sh
git pull --ff-only
node jobs.mjs live analyst
node jobs.mjs contacts
```

[Employers](companies.json) · [Role suggestions](leads.json) · [Trackr](https://app.the-trackr.com/)

Board mappings adapted from the [Career Ops employer registry](https://github.com/career-ops-hq/career-ops/tree/main/employers) by the career-ops contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
