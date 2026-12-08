# The heavy step job, sdd-step (plan sections 6 and 10.1; ADR-SDDC-06). Phase 1 has this job only.
# One execution runs one task (spec FR-27). Cloud Run retries a failed task at most once (FR-11).
# The entrypoint exits 0 for every classified result, a usage limit included, so that single retry
# is used only for infrastructure faults (FR-30, R11).

locals {
  image = "${google_artifact_registry_repository.sdd.location}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.sdd.repository_id}/sdd-cloud@${var.image_digest}"

  # Vertex mode's variables (plan section 7.3). The entrypoint removes every other credential first.
  vertex_variables = {
    CLAUDE_CODE_USE_VERTEX      = "1"
    CLOUD_ML_REGION             = var.vertex_region
    ANTHROPIC_VERTEX_PROJECT_ID = var.project_id
  }
}

resource "google_cloud_run_v2_job" "step" {
  count    = var.create_jobs ? 1 : 0
  name     = "sdd-step"
  location = var.region
  labels   = var.labels

  # Stated rather than left to the provider's default, so a provider change cannot turn it off.
  # Terraform therefore never deletes the job: create_jobs = false works only before the job exists,
  # and switching auth_mode follows docs/runbook.md instead (tasks T070).
  deletion_protection = true

  template {
    task_count = 1

    template {
      max_retries     = 1
      timeout         = var.heavy_timeout
      service_account = google_service_account.agent.email

      containers {
        image = local.image

        resources {
          limits = {
            cpu    = var.heavy_cpu
            memory = var.heavy_memory
          }
        }

        # Where the job finds its inputs and the lease (sdd_cloud.backends.open_store).
        env {
          name  = "SDD_CLOUD_BUCKET"
          value = google_storage_bucket.state.name
        }
        env {
          name  = "SDD_CLOUD_PROJECT"
          value = var.project_id
        }
        # Cloud Run does not tell a task its timeout; the job needs it to decide whether a failed
        # step can be retried in the time left (spec FR-31; tasks T024).
        env {
          name  = "SDD_TASK_TIMEOUT"
          value = var.heavy_timeout
        }

        # The credential, read from Secret Manager when the task starts. Never a plain value.
        dynamic "env" {
          for_each = local.credential == null ? [] : [local.credential]
          content {
            name = env.value.variable
            value_source {
              secret_key_ref {
                secret  = google_secret_manager_secret.credential[0].secret_id
                version = "latest"
              }
            }
          }
        }

        dynamic "env" {
          for_each = var.auth_mode == "vertex" ? local.vertex_variables : {}
          content {
            name  = env.key
            value = env.value
          }
        }
      }
    }
  }

  depends_on = [
    google_project_service.api,
    google_secret_manager_secret_iam_member.agent_reads_credential,
    google_storage_bucket_iam_member.agent_uses_state_objects,
  ]
}
