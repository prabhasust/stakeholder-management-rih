# Showcase on Google Cloud Run

A showcase copy of the hub, not a product deploy. It runs exactly what `npm run start:local` runs (simulated mode,
mock services, synthetic data pack, no tenant, no live connector) inside one container, behind one port.
Not part of the governed product tree; nothing here is used by the product, its tests or CI.

## Files

| File | What it does |
|---|---|
| `showcase.sh` | The one script: `context`, `build`, `run`, `scan`, `setup`, `push`, `deploy`, `url`, `teardown` |
| `Dockerfile` | Node 24.18.0, `npm ci --ignore-scripts`, a production build of the web app (same profile as the local start), runs `front-door.mjs` as the `node` user |
| `front-door.mjs` | Starts `scripts/start-local.ts`, then serves port 8080: `/runs/...` to the identity mock, `/api/...` to the backend-for-frontend, the rest from the web app's production build, swapping loopback addresses for the browser's address |
| `dockerignore` | What the image leaves out (agent tooling, notes, screenshots, test files, Bicep) |
| `smoke.ts` | Signs a synthetic user in and opens Home, stakeholders, a person's interaction history, risks and Ask |

The image is built from a `git archive` of one commit of `chore/sdd-factory-setup` (override with `SHOWCASE_REF`),
so only tracked files go in: never `.local/`, `.env` or the laptop's `node_modules`.

## Owner decisions (9 Dec 2026)

- Branch: "main", meaning `chore/sdd-factory-setup` (commit 63cfa9234 at build time).
- AGENTS.md "no deploy": the owner approved this showcase copy as an exception (mocks and synthetic data only,
  project `sddframework`, region `australia-southeast1`).
- Access: public, kept running.
- Audience: **a client attends.** The synthetic pack's seed reviews say "Not cleared for a client showcase (manifest
  decision 5)". The owner then cleared it for this showcase ("Cleared, start deploy") and approved the cloud steps.

## Local test (done, no cloud)

```
./showcase/showcase.sh context     # build folder in .local/showcase/
./showcase/showcase.sh build       # image srih-showcase:local
./showcase/showcase.sh run         # https://127.0.0.1:8080 (self-signed: accept the browser warning)
npx tsx showcase/smoke.ts https://127.0.0.1:8080
./showcase/showcase.sh scan        # gitleaks over the image's /app, docker history, key/env file search
```

Locally the front door serves HTTPS with the container's own self-signed certificate, because the sign-in library
refuses a plain-HTTP identity address. On Cloud Run, Google serves HTTPS and the container speaks plain HTTP.

## Cloud steps (each one approved by the owner first)

Project `sddframework`, region `australia-southeast1` only. The gcloud default project on this laptop is a different
one, so every command passes `--project`. Nothing touches the sdd-cloud jobs, their bucket, service accounts or
Terraform, or the existing `sdd` image repository.

1. `./showcase/showcase.sh setup` (once): creates the Artifact Registry repository `srih-showcase` and a runtime
   service account `srih-showcase-run` with **no roles** (the container calls no Google service).
2. `./showcase/showcase.sh push`: builds for linux/amd64 on this laptop and pushes to
   `australia-southeast1-docker.pkg.dev/sddframework/srih-showcase/srih-showcase:<commit>`. No Cloud Build, so no
   source upload to a default (US) staging bucket.
3. `SHOWCASE_PUBLIC=yes ./showcase/showcase.sh deploy`: Cloud Run service `srih-showcase`, 2 CPU, 4 GiB,
   min 0 / max 1 instance, 500 requests at once (a browser's burst of file requests must not get 429). Without `SHOWCASE_PUBLIC=yes` it stays private (Cloud Run IAM).
4. `./showcase/showcase.sh url`: prints the public address. Then `npx tsx showcase/smoke.ts <url>`.

Why one instance at most: every mock keeps its state in memory and makes its own signing keys at start, so a second
instance would not recognise a sign-in from the first. After an idle spell the instance stops; the next visit starts
a fresh hub (a few seconds) and viewers sign in again. Changes made during a showcase are lost at that point.

## Known limits

- Anyone with a public URL can sign in as any synthetic user (the sign-in is the identity mock).
- The browser gets the web app's production build, not Vite's development server. The local start still runs its
  dev server inside the container, unused: on Cloud Run its on-demand compiling and dependency re-bundling left the
  first page blank (504s) on the first deploy. `SHOWCASE_DEV_SERVER=1` switches back to it for a comparison.
- If the organisation policy blocks `allUsers` on Cloud Run, the public deploy step fails; private access still works.

## Cost

Minimum instances 0: no compute is charged while nobody is using it. Charges are for CPU and memory while requests
are being served, plus Artifact Registry storage for the image (about 0.8 GB per pushed commit). Check current prices
on the Google Cloud pricing pages for Cloud Run and Artifact Registry; this note does not quote a figure.

## Teardown

`./showcase/showcase.sh teardown` deletes the Cloud Run service, then the `srih-showcase` image repository (with
every image in it), then the `srih-showcase-run` service account. It does not touch anything else in the project.
Locally, delete the `.local/showcase/` folder and the `srih-showcase:local` Docker image.
