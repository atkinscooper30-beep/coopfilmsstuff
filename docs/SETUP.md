# Connect the accounts and publish

## 1. GitHub repository and Pages

The project is already uploaded to [atkinscooper30-beep/coopfilmsstuff](https://github.com/atkinscooper30-beep/coopfilmsstuff), and Pages is enabled. Deployment verification is in progress. Reuse this repository; the creation commands below are only for a new installation.

Use an authenticated GitHub CLI session. Never paste a GitHub token into source code or chat.

```sh
gh auth status
```

If authentication is invalid, reconnect GitHub or run `gh auth login` in your own trusted terminal. Choose your account and create a repository named `coopfilmsstuff`. A public repository allows free GitHub Pages hosting; review the visibility notes below first. From the project directory:

```sh
git init -b main
git add .
git commit -m 'Build Coopfilmsstuff portfolio'
gh repo create coopfilmsstuff --public --source=. --remote=origin --push
```

If a repository or remote already exists, reuse it rather than running repository creation again. Replace `OWNER` below with the verified GitHub account name.

In **Settings → Pages → Build and deployment**, choose **GitHub Actions**. The equivalent API operation is:

```sh
gh api --method POST repos/OWNER/coopfilmsstuff/pages -f build_type=workflow
```

Use `--method PUT` if Pages already exists. Creating a Pages site through a GitHub App or fine-grained token requires both Pages and Administration write permissions. The default workflow `GITHUB_TOKEN` cannot bootstrap it. If an integration lacks those permissions, the repository owner can choose **GitHub Actions** in [Pages settings](https://github.com/atkinscooper30-beep/coopfilmsstuff/settings/pages), including from a phone browser. Repository or organization policy may require an administrator to enable Pages or Actions writes. The workflow's `github-pages` environment must permit deployments from `main`.

Push changes to `main` or manually run **Publish portfolio** with synchronization unchecked. The workflow builds the application and deploys the generated Pages artifact. Read the deployment's returned URL instead of assuming success from a push. Custom domains can be configured through GitHub Pages later; they are not required.

## 2. Authorize Instagram

The integration uses **Instagram API with Instagram Login**, not scraping and not the retired Basic Display API.

1. Ensure `@coopfilmsstuff` is a **Creator or Business** account.
2. Create a Meta developer app and add the Instagram product with Instagram Login.
3. Add your own Instagram account to the app and complete the account authorization flow.
4. Grant `instagram_business_basic`. This read-only portfolio workflow does not need publishing, messaging, comment, or insights permissions.
5. Obtain the Instagram user ID and a long-lived access token. Use the Meta dashboard's token tools or the documented server-side exchange. A short-lived OAuth token is not suitable for scheduled use.

For an app using its own/managed account, Standard Access may be sufficient when the account has the required app role. Serving other people's accounts requires the applicable Meta access level and review. A linked Facebook Page is not required for this Instagram Login route.

Official instructions: [Instagram business login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login).

## 3. Select an image-capable model

The curation client uses an OpenAI-compatible chat-completions endpoint with image inputs. Choose a model that actually supports images and structured JSON output, then set its exact provider model identifier. A text-only model cannot assess the photographs.

For a hosted provider, store its API key and configure the base URL and model in GitHub. Apply a spending limit in the provider's account. Changing the model can change score calibration; review the next results before relying on the same threshold.

For local inference, Ollama offers open-weight vision models such as [qwen2.5vl:7b](https://ollama.com/library/qwen2.5vl:7b). Its OpenAI-compatible endpoint is normally `http://localhost:11434/v1`. This requires adequate local memory and compute. A GitHub-hosted runner cannot access your laptop's localhost; run synchronization locally or adapt the workflow to a properly secured self-hosted runner. Do not expose an unauthenticated model endpoint to the internet.

## 4. Store secrets and variables

In **Settings → Secrets and variables → Actions**, add these **repository secrets**:

| Secret | Purpose |
| --- | --- |
| `INSTAGRAM_ACCESS_TOKEN` | Authorized, long-lived Instagram token |
| `INSTAGRAM_USER_ID` | Instagram API user ID for the authorized account |
| `VISION_API_KEY` | Hosted image-model API credential |
| `TOKEN_SECRET_WRITER` | Optional fine-grained GitHub token for automatic Instagram token renewal; see below |

Add these **repository variables**:

| Variable | Value |
| --- | --- |
| `VISION_API_URL` | OpenAI-compatible base URL; defaults to `https://api.openai.com/v1` |
| `VISION_MODEL` | Exact image-capable model identifier; required |
| `INSTAGRAM_API_VERSION` | Defaults to `v27.0`; review Meta version support before changing |
| `INSTAGRAM_SYNC_ENABLED` | Set to `true` only after a successful manual sync to enable six-hour scheduled checks; unset or `false` skips them |
| `INSTAGRAM_TOKEN_RENEWAL_ENABLED` | Set to `true` only after a successful manual token renewal to enable monthly renewal; unset or `false` skips it |

The CLI can set secrets through its hidden prompt:

```sh
gh secret set INSTAGRAM_ACCESS_TOKEN --repo OWNER/coopfilmsstuff
gh secret set INSTAGRAM_USER_ID --repo OWNER/coopfilmsstuff
gh secret set VISION_API_KEY --repo OWNER/coopfilmsstuff
gh variable set VISION_MODEL --repo OWNER/coopfilmsstuff
```

Do not add any secret to a `VITE_` variable. Vite variables are public browser code. Do not print environment variables or include credentials in commit messages, issue bodies, workflow inputs, or screenshots.

## 5. Run and review the first synchronization

Run **Actions → Publish portfolio → Run workflow**, enable synchronization, and inspect the job result. This explicit manual action runs even while `INSTAGRAM_SYNC_ENABLED` is unset; missing credentials cause a clear failure rather than a skipped check. Missing credentials, model failures or incomplete fetches must be fixed before claiming the portfolio is self-updating. The prior deployed website remains live if a run fails.

To run locally, copy `.env.example` to `.env`, fill it in privately, and load those values into your shell. The scripts use environment variables; they do not automatically load `.env`.

```sh
set -a
. ./.env
set +a
python -m pip install -r requirements.txt
python scripts/sync_instagram.py
python scripts/review_server.py
```

Use only a `.env` file you created and trust: sourcing a file executes shell code. Keep it ignored by Git.

The default policy scores at most 40 previously unassessed images per run. Large accounts are imported across multiple runs, limiting the initial inference bill. Adjust `maxNewAnalyses` in `data/curation.json` only after checking the provider budget. The default automatic threshold is 82/100, with up to 30 images and 10 per category; manual overrides express your editorial choice.

Review selections in the local interface. Approvals and pins can deliberately override AI ranking; rejection removes an image even if the AI score is high. A score or category override changes future selection. Preserve `data/overrides.json` in version control. Click **Publish locally** after editing to rebuild the selection from locally cached originals, check the local portfolio, and push the changes. If originals are missing, run synchronization locally first. Videos require manual approval and link to their original Instagram posts; no film-quality score is inferred from a thumbnail.

After a successful manual synchronization and review, set `INSTAGRAM_SYNC_ENABLED` to `true` in **Settings → Secrets and variables → Actions → Variables**. Set it to `false` to pause scheduled checks later. When it is unset or `false`, scheduled workflow runs skip synchronization, build and deployment; normal pushes and manual deployments continue to work.

## 6. Keep Instagram authorization valid

Long-lived Instagram tokens normally last 60 days. A valid token at least 24 hours old can be refreshed. An expired or revoked token requires authorization again.

For automatic renewal, create a **fine-grained GitHub token limited to this repository** with **Secrets: write**, then save it as `TOKEN_SECRET_WRITER`. The normal workflow `GITHUB_TOKEN` cannot update repository secrets. Choose a suitable expiry for this token and set a reminder to renew it.

First run **Actions → Renew Instagram authorization → Run workflow** manually and inspect the result. Manual renewal always performs credential checks even when scheduled renewal is disabled. After it succeeds, set the repository variable `INSTAGRAM_TOKEN_RENEWAL_ENABLED` to `true`. The enabled schedule runs on the first of each month; an unset or `false` value skips it. It refreshes the Instagram token and immediately replaces `INSTAGRAM_ACCESS_TOKEN` through `gh secret set`, passing the new value through stdin. It does not write the token to a file or print it. Do not run it on a token younger than 24 hours. Inspect its first successful run.

If you prefer not to grant secret-update permission, leave `INSTAGRAM_TOKEN_RENEWAL_ENABLED` unset or `false` and refresh/re-authorize the Instagram token manually before it expires, updating the repository secret each time. Scheduled syncing cannot continue with an expired token.

References: [Meta token lifecycle](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login), [GitHub Actions secrets API permissions](https://docs.github.com/en/rest/actions/secrets).
