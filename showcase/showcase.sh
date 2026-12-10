#!/usr/bin/env bash
# Showcase copy of the Stakeholder Relationship Intelligence Hub on Google Cloud Run.
# Simulated mode only: mock services and the synthetic data pack, no tenant, no live connector. Not a product deploy.
#
# One step per subcommand, so a person runs (or approves) each cloud step on its own:
#   context    make the build folder from a git archive of one commit (no cloud)
#   build      build the image for this computer (no cloud)
#   run        run that image on http://localhost:8080 (no cloud)
#   scan       gitleaks over the build folder, and the image's layer history (no cloud)
#   setup      ONE-TIME, cloud: Artifact Registry repository and a runtime service account with no roles
#   push       cloud: build for linux/amd64 and push to Artifact Registry
#   deploy     cloud: deploy the Cloud Run service (private unless SHOWCASE_PUBLIC=yes)
#   url        print the service address
#   teardown   cloud: delete the service, the image repository and the service account
#
# Settings (environment variables, all optional):
#   SHOWCASE_REF      branch or commit to build      (default chore/sdd-factory-setup)
#   GCP_PROJECT       Google Cloud project           (default sddframework)
#   SHOWCASE_PUBLIC   yes = anyone with the URL      (default no: Cloud Run IAM, viewers need run.invoker)
set -euo pipefail

REGION="australia-southeast1"           # residency rule: Australian region only, never change
PROJECT="${GCP_PROJECT:-sddframework}"
REF="${SHOWCASE_REF:-chore/sdd-factory-setup}"
SERVICE="srih-showcase"
REPOSITORY="srih-showcase"
RUNTIME_ACCOUNT="srih-showcase-run"
LOCAL_IMAGE="srih-showcase:local"

ROOT="$(git -C "$(dirname "$0")/.." rev-parse --show-toplevel)"
COMMIT="$(git -C "$ROOT" rev-parse --short=9 "$REF^{commit}")"
CONTEXT="$ROOT/.local/showcase/context-$COMMIT"
REMOTE_IMAGE="$REGION-docker.pkg.dev/$PROJECT/$REPOSITORY/$SERVICE:$COMMIT"

say() { printf 'showcase: %s\n' "$*"; }

make_context() {
  say "build folder from $REF at $COMMIT"
  rm -rf "$CONTEXT"
  mkdir -p "$CONTEXT/.showcase"
  # Tracked files of that one commit only: the laptop's .local/, .env and node_modules never go in.
  git -C "$ROOT" archive --format=tar "$COMMIT" | tar -x -C "$CONTEXT"
  cp "$ROOT/showcase/front-door.mjs" "$CONTEXT/.showcase/front-door.mjs"
  cp "$ROOT/showcase/Dockerfile" "$CONTEXT/Dockerfile"
  cp "$ROOT/showcase/dockerignore" "$CONTEXT/.dockerignore"
  say "build folder: $CONTEXT"
}

need_context() { [ -d "$CONTEXT" ] || make_context; }

case "${1:-}" in
  context)
    make_context
    ;;
  build)
    need_context
    docker build --tag "$LOCAL_IMAGE" "$CONTEXT"
    ;;
  run)
    # Local HTTPS with the container's own self-signed certificate: accept the browser's warning for this test only.
    say "open https://127.0.0.1:8080 once the line 'front door open' shows; Ctrl+C stops it"
    docker run --rm --init --name srih-showcase-local --publish 127.0.0.1:8080:8080 \
      --env SHOWCASE_LOCAL_HTTPS=1 "$LOCAL_IMAGE"
    ;;
  scan)
    # Scan what is really in the image (its /app folder, without node_modules), not the whole build folder.
    IMAGE_FILES="$ROOT/.local/showcase/image-files-$COMMIT"
    rm -rf "$IMAGE_FILES" && mkdir -p "$IMAGE_FILES"
    CONTAINER="$(docker create "$LOCAL_IMAGE")"
    docker export "$CONTAINER" | tar -x -C "$IMAGE_FILES" --exclude 'app/node_modules' app
    docker rm "$CONTAINER" >/dev/null
    say "gitleaks over the image's /app (the repository's .gitleaks.toml applies):"
    gitleaks dir "$IMAGE_FILES/app" --config "$ROOT/.gitleaks.toml" --no-banner --redact --exit-code 0 \
      --report-format json --report-path "$IMAGE_FILES.gitleaks.json"
    say "findings (secret values redacted), file and rule only; read each one before pushing:"
    python3 -c "import json,sys; [print(f['RuleID'], f['File'].split('/app/',1)[1], f['StartLine']) for f in json.load(open(sys.argv[1]))]" \
      "$IMAGE_FILES.gitleaks.json"
    say "image layers (look for ARG/ENV values that look like secrets; there should be none):"
    docker history --no-trunc --format '{{.CreatedBy}}' "$LOCAL_IMAGE"
    say "files in the image that look like keys or env files (should be none):"
    docker run --rm --entrypoint sh "$LOCAL_IMAGE" -c \
      "find /app -path /app/node_modules -prune -o \( -name '.env' -o -name '.env.*' -o -name '*.pem' -o -name '*.key' -o -name 'agent.env' \) -print"
    ;;
  setup)
    gcloud artifacts repositories create "$REPOSITORY" --project "$PROJECT" --location "$REGION" \
      --repository-format docker --description "SRIH showcase images (synthetic data only)"
    # The container calls no Google service, so its identity gets no roles at all.
    gcloud iam service-accounts create "$RUNTIME_ACCOUNT" --project "$PROJECT" \
      --display-name "SRIH showcase runtime (no roles)"
    gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet
    ;;
  push)
    need_context
    docker buildx build --platform linux/amd64 --tag "$REMOTE_IMAGE" --push "$CONTEXT"
    ;;
  deploy)
    ACCESS="--no-allow-unauthenticated"
    [ "${SHOWCASE_PUBLIC:-no}" = "yes" ] && ACCESS="--allow-unauthenticated"
    # One instance at most: every mock keeps its state in memory, so a second instance would not know the sign-in.
    # Zero instances when idle: nothing runs and nothing is charged for compute between visits.
    # High concurrency: with one instance, a browser's burst of parallel file requests must not be refused (429).
    gcloud run deploy "$SERVICE" --project "$PROJECT" --region "$REGION" \
      --image "$REMOTE_IMAGE" --service-account "$RUNTIME_ACCOUNT@$PROJECT.iam.gserviceaccount.com" \
      --port 8080 --cpu 2 --memory 4Gi --cpu-boost \
      --min-instances 0 --max-instances 1 --concurrency 500 --timeout 300 \
      --labels purpose=showcase,data=synthetic \
      "$ACCESS"
    ;;
  url)
    gcloud run services describe "$SERVICE" --project "$PROJECT" --region "$REGION" --format 'value(status.url)'
    ;;
  teardown)
    gcloud run services delete "$SERVICE" --project "$PROJECT" --region "$REGION" --quiet
    gcloud artifacts repositories delete "$REPOSITORY" --project "$PROJECT" --location "$REGION" --quiet
    gcloud iam service-accounts delete "$RUNTIME_ACCOUNT@$PROJECT.iam.gserviceaccount.com" --project "$PROJECT" --quiet
    ;;
  *)
    sed -n '2,20p' "$0"
    exit 2
    ;;
esac
