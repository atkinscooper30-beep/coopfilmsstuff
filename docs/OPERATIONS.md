# Operations and security

## Publication boundaries

GitHub Pages is static hosting. Instagram and AI requests run in trusted local scripts or GitHub Actions, never in the visitor's browser. The local review server is bound to loopback and is not deployed as a public admin application. GitHub access controls who can change the source, policies and manual overrides.

The public website reads only the published portfolio manifest and selected optimized images. A public source repository also exposes any committed catalog metadata, scores and overrides, even if an image is not selected for the portfolio. Do not put confidential client details or private session notes in those files. Repository history retains prior versions. A private repository offers stronger source privacy but its GitHub Pages availability depends on your GitHub plan; Pages itself may still be public.

Unselected originals must not be uploaded as public workflow artifacts or unencrypted Actions caches. The publication workflow intentionally does not cache `.cache/instagram` between hosted runs. Model-analysis reuse is provided by the catalog; media may need to be downloaded again to regenerate selected variants. Local caches stay on the local machine and must remain ignored by Git.

## Selection behavior

Model scores are editorial estimates based on the actual image. Engagement metrics are not a quality proxy and are not sent to the model. Image similarity is approximate: a tight crop or a substantially different edit may evade a perceptual-hash match. Inspect bursts and near duplicates in the review tool.

A scheduled run compares available images with the current selection and honors manual overrides. Stronger qualifying work can replace weaker automatic selections. Pinning expresses an explicit editorial preference. Rejecting an image prevents AI selection until the override is changed. Do not interpret a missing image as a model verdict before checking workflow errors and category/threshold settings.

Instagram video posts are not individual photographs. Never describe a thumbnail score as an assessment of an entire film. Film entries, graphic design and additional approved uploads must preserve accurate source attribution.

## Scheduling limits

Scheduled checks are opt-in: set the repository variable `INSTAGRAM_SYNC_ENABLED` to `true` after a successful manual sync. When unset or `false`, scheduled runs skip synchronization, build and deployment, so an unconfigured account does not fail or redeploy every six hours. Pushes and ordinary manual deployments remain available. Explicit manual synchronization still runs and reports missing credentials as an error. Enabled checks run at minute 17 every six hours to avoid the busiest top-of-hour period. This is periodic polling, not an instant upload notification. GitHub can delay or drop scheduled jobs during high load. Schedules run only from the default branch; this project expects `main`. Public-repository scheduled workflows can be disabled after 60 days without repository activity. Check the Actions page periodically, including when no new work has been published for a while.

Token renewal has a separate switch, `INSTAGRAM_TOKEN_RENEWAL_ENABLED`. Set it to `true` after a successful manual renewal to allow the monthly schedule. Leave it unset or `false` to skip scheduled renewal. An explicit manual renewal always attempts the operation and reports configuration errors. These switches are repository variables, not secrets; they contain no credentials.

The sync and deployment share one serialized workflow. A bot-authored commit using `GITHUB_TOKEN` does not trigger another push workflow, so the same run explicitly builds and deploys the resulting branch. Pushes and renewal jobs use the same concurrency group to reduce overlapping changes. GitHub concurrency retains at most one pending run; frequent pushes may replace an older pending run.

[GitHub schedule behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) and [disabled workflows](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).

## Failure response

- **Instagram authorization failed:** check token expiry, account role/type, app permissions and user ID. Reauthorize through Meta when necessary. Never disable authentication as a workaround.
- **Vision request failed or quota exhausted:** check the model name, endpoint compatibility, quota and provider status. Fix the provider before running synchronization again; do not substitute fabricated scores.
- **Publication failed:** inspect the first failed Actions step. Check repository Pages configuration, environment deployment rules and permissions. The last successful deployment remains available.
- **Bot push rejected:** check branch protections. If the repository requires pull requests, adapt the sync to create a reviewed PR; do not silently bypass the rule.
- **Unexpected selection:** inspect the per-image assessment, adjust the threshold, or add a manual override. Preserve the previous manifest while investigating.

GitHub's Actions tab is the source of operational truth. A workflow file existing in the repository does not mean the workflow has run successfully. Enable GitHub failure notifications for the repository.

## Cost control

Only new or changed images should require new model assessments. Model quality, latency and price depend on the provider. Use provider budgets and review the initial import: an established Instagram account can contain many images, including carousel children. Image optimization is local; hosted vision inference is not assumed free.

[GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) explains standard runner allowances. Open-source local vision avoids per-image provider bills but requires hardware and operation. Do not upload client-sensitive photographs to a model provider without checking that provider's data policy and your client permissions.
