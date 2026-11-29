# Validation and remaining launch work

## Verified locally

- Production build succeeds for both relative hosting and a GitHub Pages repository subpath.
- Build verification resolves every HTML/CSS asset reference, checks the social-preview dimensions, and validates canonical, Open Graph and sitemap URLs when a deployment URL is configured.
- Four frontend/data unit tests pass: repository paths, unsafe media URL rejection, category/featured filtering and gallery navigation datasets, and published image references.
- Twenty-five Python tests pass: full parent/carousel pagination; scoring validation; stronger duplicate replacement; overrides/pins/rejection; category quotas; responsive WebP output; failed-scan preservation; account mismatch; model/rubric/content cache invalidation; deferred reanalysis; and local reviewer request protections.
- Four token-renewal tests pass, including token redaction and secret transmission through stdin.
- Both GitHub Actions workflow files parse successfully; deployment explicitly follows the synchronization commit within the same workflow.
- The production dependency audit reported zero known vulnerabilities at verification time.
- The booking address is the user-confirmed `Coopfilmsstuff@gmail.com`. The inquiry form prepares an email in the visitor's mail application; the visitor must send it there. It does not claim a server received the inquiry.
- Local fonts include their open-source license files. The Sony-inspired camera is an original procedural illustration. No fabricated photographs, clients or achievements are included.

## Not verified / not connected

- No public GitHub repository or Pages deployment was created. The environment's GitHub credential was invalid and no connected GitHub tool became available.
- Instagram authorization, account type/user ID and vision-provider credentials were not supplied. No real Instagram fetch, image assessment or scheduled synchronization has run.
- Only a design reference video was supplied. The published portfolio manifest remains empty until real photographs are authorized/imported; the site links visitors to the real Instagram profile in the meantime.
- Desktop/mobile visual inspection and browser interaction tests remain blocked by the environment. `sites-preview` reported a relay readiness timeout; the browser tool reported `the gaas-browser node_repl sandbox cannot be disabled`. No screenshot or browser pass is claimed.
- Camera frame rate, actual mobile GPU behavior, contact email handoff, screen-reader behavior and real-media layout still need browser/device checks.
- Instagram films require manual approval and currently link to their original Instagram posts. Film thumbnails are not scored as photographs.

## Launch checklist

1. Authenticate GitHub and identify the repository owner; create/push the prepared project and enable GitHub Pages Actions deployment.
2. Authorize the Instagram Creator/Business account, configure the vision endpoint/model and add GitHub Secrets as described in SETUP.md.
3. Run the first sync and inspect every selected photograph in the local review UI; apply and publish overrides as needed.
4. Run desktop/mobile/tablet browser checks using the real images, including category filters, full-screen viewer, keyboard navigation, reduced motion, menu and booking email flow.
5. Verify the actual Pages URL and the first scheduled run. Check token renewal and failure notifications.

See SETUP.md for concrete commands and OPERATIONS.md for operating limits. The code is prepared for these steps; their successful execution is still required before describing the portfolio as live or self-updating.
