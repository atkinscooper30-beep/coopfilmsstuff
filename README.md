# Coopfilmsstuff

A cinematic photography and filmmaking portfolio for **@coopfilmsstuff**, built with React, Vite, Three.js and GSAP. The website is hosted on GitHub Pages; GitHub Actions can fetch authorized Instagram media, assess photographs with a vision model, and publish a curated selection.

**Connection status:** the source is uploaded to [atkinscooper30-beep/coopfilmsstuff](https://github.com/atkinscooper30-beep/coopfilmsstuff), and the [website is live](https://atkinscooper30-beep.github.io/coopfilmsstuff/). GitHub Actions deployment and public HTTP asset checks passed on December 1, 2026. Instagram authorization and live synchronization remain unconfigured. The initial catalog contains no invented portfolio photographs. Supplied reference footage informs the design and is not presented as Coopfilmsstuff client work.

## Local development

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 3000
```

```sh
npm test
npm run build
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
python -m unittest discover -s .github/tests -v
```

The production output is `dist/`. Set `VITE_BASE_PATH=/repository-name/` when building for a GitHub project URL. The deployment workflow obtains the correct path from GitHub Pages automatically.

## Connect and publish

Follow [the setup guide](docs/SETUP.md) to authorize the Instagram account, choose a vision model, store credentials as GitHub Secrets, and enable scheduled updates. Repository creation and Pages setup are already complete for the linked repository. The website never receives Instagram or vision API credentials.

The `Publish portfolio` workflow runs on pushes to `main`. Scheduled Instagram checks remain off until the repository variable `INSTAGRAM_SYNC_ENABLED` is set to `true`; once enabled, they run approximately every six hours. Disabled schedules skip synchronization, build and deployment. For a manual sync, open **Actions → Publish portfolio → Run workflow**, and enable **Fetch Instagram and curate new photographs before publishing**. Ordinary manual deployment leaves that checkbox off. Explicit manual sync still runs credential checks even when scheduled checks are disabled. Monthly token renewal is separately controlled by `INSTAGRAM_TOKEN_RENEWAL_ENABLED=true`; see the setup guide.

## How curation works

The synchronization script retrieves posts through the authorized Instagram API and traverses every carousel child. Each photograph is scored out of 100 using image content: composition, sharpness, lighting, color, storytelling, subject isolation, and professional quality. Likes and engagement are excluded. Perceptual similarity checks suppress weaker alternatives. Selection thresholds and collection limits live in `data/curation.json`.

AI scores are subjective editorial suggestions, not an objective ranking of your talent. The model can make mistakes, especially with intentional blur, grain, stage lighting or unusual compositions. Review the results and use the overrides whenever your creative intent differs.

```sh
python scripts/review_server.py
```

Open the loopback address printed by that command. Use the local review interface to approve, remove, pin, or override a photograph. Overrides are saved to `data/overrides.json`; commit and push them so the next synchronization honors them. See the setup guide for credential loading and the exact review behavior. This local tool is not a public administration endpoint.

## Hosting and operating costs

The frontend and curation code use open-source libraries. GitHub Pages and standard GitHub-hosted Actions runners are available without usage charges for public repositories within GitHub's service limits. Vision inference is separate: a hosted model may incur charges. A local Ollama vision model avoids per-image API fees but needs suitable hardware and a runner that can reach it. No free, permanent hosted vision quota is assumed.

Read [operations and security](docs/OPERATIONS.md) before enabling unattended publication, especially repository visibility, token expiry, and workflow failure handling.

## Current validation

See [validation and remaining launch work](docs/VALIDATION.md) for the checks that passed and the account/browser steps still pending. Booking email and brand copy are configurable in `public/data/site.json`.
