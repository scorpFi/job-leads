# UK Job Leads

**[Browse jobs](JOBS.md)** · [Hiring teams](CONTACTS.md) · [Latest scan](https://github.com/scorpFi/job-leads/actions/workflows/daily.yml)

I use this [personal experiment](https://github.com/scorpFi) to see what’s new without opening the same careers pages every morning.

## Find a job

1. Search the [shortlist](JOBS.md) for a role or city.
2. **Added** shows when the lead appeared here. **Updated** shows when the list was refreshed. Both use UTC.
3. **Check the employer’s advert.** Jobs can expire, and a [hiring inbox](CONTACTS.md) may only cover one role.

## How it works

[GitHub Actions](.github/workflows/daily.yml) runs a script daily at 06:00 UTC. It checks [selected boards](boards.json), samples up to 80 others and adds up to 10 employers with matching UK listings.

Coverage varies. Failed feeds are marked `unavailable` in [daily.json](daily.json). Returning jobs can get a new timestamp.

## Search your own copy

Ask your agent to follow [AGENTS.md](AGENTS.md) and verify three matches. Personal checks stay in `.local/`.

Or run these commands inside your clone with Git and Node.js 22 or newer.

```sh
git pull --ff-only
node jobs.mjs live analyst
node jobs.mjs contacts
```

[Employers](companies.json) · [Role suggestions](leads.json) · [Shared inboxes](contacts.json) · [Trackr](https://app.the-trackr.com/)

Board mappings adapted from the [Career Ops employer registry](https://github.com/career-ops-hq/career-ops/tree/main/employers) by the career-ops contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
