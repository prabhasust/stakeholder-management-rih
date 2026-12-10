# The dispatcher and nightly jobs (plan sections 10.1 and 12; spec FR-37, FR-40; tasks T046).
# Both run the step jobs' image, told what to be by SDD_JOB_KIND. Neither reads a secret: the
# dispatcher only starts jobs and the nightly suite needs no Claude (plan section 7.1).

locals {
  # PROPOSAL: the smallest size and a short timeout; one dispatcher pass takes seconds.
  dispatch_size = { cpu = "1", memory = "512Mi", timeout = "600s" }
}

resource "google_cloud_run_v2_job" "dispatch" {
  count    = var.create_jobs ? 1 : 0
  name     = "sdd-dispatch"
  location = var.region
  labels   = var.labels

  deletion_protection = true # as for the step jobs (tasks T070)

  template {
    task_count = 1

    template {
      max_retries     = 1
      timeout         = local.dispatch_size.timeout
      service_account = google_service_account.dispatch.email

      containers {
        image = local.image

        resources {
          limits = {
            cpu    = local.dispatch_size.cpu
            memory = local.dispatch_size.memory
          }
        }

        env {
          name  = "SDD_JOB_KIND"
          value = "dispatch"
        }
        env {
          name  = "SDD_CLOUD_BUCKET"
          value = google_storage_bucket.state.name
        }
        env {
          name  = "SDD_CLOUD_PROJECT"
          value = var.project_id
        }
        # The dispatcher reaches Cloud Run in this region to list and start executions.
        env {
          name  = "SDD_CLOUD_REGION"
          value = var.region
        }
      }
    }
  }

  depends_on = [
    google_project_service.api,
    google_storage_bucket_iam_member.dispatch_uses_state_objects,
  ]
}

resource "google_cloud_run_v2_job" "nightly" {
  count    = var.create_jobs ? 1 : 0
  name     = "sdd-nightly"
  location = var.region
  labels   = var.labels

  deletion_protection = true

  template {
    task_count = 1

    template {
      # A failed suite is a result and exits 0, so this retry is only for a fault of the job.
      max_retries     = 1
      timeout         = var.nightly_timeout
      service_account = google_service_account.nightly.email

      containers {
        image = local.image

        # The full browser suite runs here, so it has the heavy size (plan section 10.1).
        resources {
          limits = {
            cpu    = var.heavy_cpu
            memory = var.heavy_memory
          }
        }

        env {
          name  = "SDD_JOB_KIND"
          value = "nightly"
        }
        env {
          name  = "SDD_CLOUD_BUCKET"
          value = google_storage_bucket.state.name
        }
        env {
          name  = "SDD_CLOUD_PROJECT"
          value = var.project_id
        }
      }
    }
  }

  depends_on = [
    google_project_service.api,
    google_storage_bucket_iam_member.nightly_uses_state_objects,
  ]
}
