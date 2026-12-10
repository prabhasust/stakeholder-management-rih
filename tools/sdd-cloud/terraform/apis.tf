# The Google Cloud APIs sdd-cloud uses (plan section 10.1). Vertex AI only in vertex mode.
# disable_on_destroy is false: turning an API off could break something else in the project.

locals {
  apis = concat([
    "artifactregistry.googleapis.com",
    "cloudbuild.googleapis.com",
    "cloudscheduler.googleapis.com",
    "iam.googleapis.com",
    "logging.googleapis.com",
    "run.googleapis.com",
    "secretmanager.googleapis.com",
    "storage.googleapis.com",
  ], var.auth_mode == "vertex" ? ["aiplatform.googleapis.com"] : [])
}

resource "google_project_service" "api" {
  for_each           = toset(local.apis)
  service            = each.value
  disable_on_destroy = false
}
