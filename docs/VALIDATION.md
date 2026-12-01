# Validation and remaining launch work

## Verified locally

- Production build succeeds for both relative hosting and a GitHub Pages repository subpath.
- Build verification resolves every HTML/CSS asset reference, checks the social-preview dimensions, and validates canonical, Open Graph and sitemap URLs when a deployment URL is configured.
- Four frontend/data unit tests pass: repository paths, unsafe media URL rejection, category/featured filtering and gallery navigation datasets, and published image references.
- Twenty-five Python tests pass: full parent/carousel pagination; scoring validation; stronger duplicate replacement; overrides/pins/rejection; category quotas; responsive WebP output; failed-scan preservation; account mismatch; model/rubric/content cache invalidation; deferred reanalysis; and local reviewer request protections.
- Four token-renewal tests pass, including token redaction and secret transmission through stdin.
- Five workflow-condition tests pass against the actual YAML job expressions: disabled/unconfigured schedules skip all jobs, enabled schedules require successful sync before deployment, manual operations ignore schedule switches, push/manual deployments work before Instagram setup, and canceled runs do not build or deploy.
- Both GitHub Actions workflow files parse successfully; deployment explicitly follows the synchronization commit within the same workflow.
- The production dependency audit reported zero known vulnerabilities at verification time.
- The booking address is the user-confirmed `Coopfilmsstuff@gmail.com`. The inquiry form prepares an email in the visitor's mail application; the visitor must send it there. It does not claim a server received the inquiry.
- Local fonts include their open-source license files. The Sony-inspired camera is an original procedural illustration. No fabricated photographs, clients or achievements are included.

## Verified account setup

- The public repository [atkinscooper30-beep/coopfilmsstuff](https://github.com/atkinscooper30-beep/coopfilmsstuff) has been created and the prepared source uploaded.
- GitHub Pages deployment succeeded in [workflow 46409024296](https://github.com/atkinscooper30-beep/coopfilmsstuff/actions/runs/46409024296). The [public website](https://atkinscooper30-beep.github.io/coopfilmsstuff/) returned HTTP 200 on December 1, 2026. Live JavaScript, CSS, font, social-preview, sitemap, robots, site configuration and portfolio manifest requests also returned HTTP 200. The deployed contact email matched the confirmed address.

## Not verified / not connected
- Instagram authorization, account type/user ID and vision-provider credentials were not supplied. No real Instagram fetch, image assessment or scheduled synchronization has run.
- Only a design reference video was supplied. The published portfolio manifest remains empty until real photographs are authorized/imported; the site links visitors to the real Instagram profile in the meantime.
- Desktop/mobile visual inspection and browser interaction tests remain blocked by the environment. `sites-preview` reported a relay readiness timeout; the browser tool reported `the gaas-browser node_repl sandbox cannot be disabled`. No screenshot or browser pass is claimed.
- Camera frame rate, actual mobile GPU behavior, contact email handoff, screen-reader behavior and real-media layout still need browser/device checks.
- Instagram films require manual approval and currently link to their original Instagram posts. Film thumbnails are not scored as photographs.

## Launch checklist

1. Public deployment is verified. Monitor subsequent deployment results in GitHub Actions.
2. Authorize the Instagram Creator/Business account, configure the vision endpoint/model and add GitHub Secrets as described in SETUP.md.
3. Run the first sync and inspect every selected photograph in the local review UI; apply and publish overrides as needed.
4. Run desktop/mobile/tablet browser checks using the real images, including category filters, full-screen viewer, keyboard navigation, reduced motion, menu and booking email flow.
5. After successful manual runs, enable `INSTAGRAM_SYNC_ENABLED` and, if configured, `INSTAGRAM_TOKEN_RENEWAL_ENABLED`. Verify the first enabled scheduled run, token renewal and failure notifications. Until enabled, scheduled jobs skip without rebuilding the website.

See SETUP.md for concrete commands and OPERATIONS.md for operating limits. The website is live. The remaining authorization, real-media and browser/device checks are required before describing Instagram auto-curation as operational or the full portfolio as visually verified.
