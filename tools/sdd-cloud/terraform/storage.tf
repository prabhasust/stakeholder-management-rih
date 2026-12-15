# The state bucket: bundles, state archives, leases, the queue and events (plan sections 5.1, 10.1).
# Private, uniform access, versioned, in one Australian region (spec NFR-04, NFR-05).

locals {
  # The files a run writes under features/<F-NNN>/runs/<run-id>/ (plan section 5.1). Lifecycle rules
  # take no wildcards, so the retention rule matches the features/ prefix and these file names.
  # The lease (lease.json) and coordinator drafts (*.md) do not match, so they are kept.
  run_file_names = [
    "/manifest.json", "/repo.bundle", "/state.tar.gz", "/log.txt", "/audit.jsonl",
    "/outcome.json", "/progress.json", "/checkpoint.bundle", "/result.json",
  ]
}

resource "google_storage_bucket" "state" {
  name                        = var.bucket_name
  location                    = var.region
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false
  labels                      = var.labels

  versioning {
    enabled = true
  }

  lifecycle_rule {
    condition {
      days_since_noncurrent_time = var.noncurrent_days
    }
    action {
      type = "Delete"
    }
  }

  lifecycle_rule {
    condition {
      age            = var.run_retention_days
      matches_prefix = ["features/"]
      matches_suffix = local.run_file_names
    }
    action {
      type = "Delete"
    }
  }

  lifecycle_rule {
    condition {
      age            = var.event_retention_days
      matches_prefix = ["events/"]
    }
    action {
      type = "Delete"
    }
  }

  # A gate suite's request, bundle, results and logs (spec FR-60) are kept as long as a run's. The
  # coordinator's copy of the report stays on the laptop.
  lifecycle_rule {
    condition {
      age            = var.run_retention_days
      matches_prefix = ["gate-suite/"]
    }
    action {
      type = "Delete"
    }
  }

  depends_on = [google_project_service.api]
}
