# Tests for the phase 5 Terraform (plan sections 10.1 and 10.2; tasks T055, T056).
# T055: an optional Cloud Build trigger that builds the job image when a person pushes a matching tag.
# Off by default: the owner builds with `sdd-cloud image build`.
# They run with a mock Google provider: no credentials, no project, nothing is created.
# Run from tools/sdd-cloud/terraform: terraform init -backend=false && terraform test

mock_provider "google" {
  mock_resource "google_service_account" {
    defaults = {
      email  = "sdd-agent@sdd-test-project.iam.gserviceaccount.com"
      member = "serviceAccount:sdd-agent@sdd-test-project.iam.gserviceaccount.com"
    }
  }
}

override_resource {
  target = google_service_account.builder
  values = {
    id     = "projects/sdd-test-project/serviceAccounts/sdd-builder@sdd-test-project.iam.gserviceaccount.com"
    email  = "sdd-builder@sdd-test-project.iam.gserviceaccount.com"
    member = "serviceAccount:sdd-builder@sdd-test-project.iam.gserviceaccount.com"
  }
}

# Synthetic test values. The owner's real values live only in their own *.tfvars file (spec Q3).
variables {
  project_id           = "sdd-test-project"
  bucket_name          = "sdd-test-state"
  image_digest         = "sha256:0000000000000000000000000000000000000000000000000000000000000000"
  noncurrent_days      = 7
  run_retention_days   = 30
  event_retention_days = 30
  image_keep           = 3
  log_retention_days   = 30
}

# --- T055: the build trigger -------------------------------------------------------------------

run "the_build_trigger_is_off_by_default" {
  command = plan
  assert {
    condition = (length(google_cloudbuild_trigger.image) == 0
      && length(google_service_account.builder) == 0
      && length(google_artifact_registry_repository_iam_member.builder_writes_images) == 0
    && length(google_project_iam_member.builder_writes_logs) == 0)
    error_message = "With enable_build_trigger off there is no trigger and no builder identity (plan section 10.1)."
  }
}

run "with_the_trigger_on_a_pushed_tag_builds_the_image_in_australia" {
  variables {
    enable_build_trigger     = true
    build_trigger_repository = "projects/sdd-test-project/locations/australia-southeast1/connections/sdd-github/repositories/sdd-sample"
  }
  assert {
    condition = (google_cloudbuild_trigger.image[0].name == "sdd-cloud-image"
      && google_cloudbuild_trigger.image[0].location == "australia-southeast1"
    && google_cloudbuild_trigger.image[0].filename == "tools/sdd-cloud/image/cloudbuild.yaml")
    error_message = "The trigger runs the image's own build file, in the Australian region (NFR-05)."
  }
  assert {
    condition = (google_cloudbuild_trigger.image[0].repository_event_config[0].repository == var.build_trigger_repository
      && google_cloudbuild_trigger.image[0].repository_event_config[0].push[0].tag == "^sdd-cloud-image-.+$"
    && google_cloudbuild_trigger.image[0].repository_event_config[0].push[0].branch == null)
    error_message = "Only a pushed tag starts a build, never a pushed branch: a person decides when to build."
  }
  assert {
    condition     = google_cloudbuild_trigger.image[0].substitutions["_REGION"] == "australia-southeast1"
    error_message = "The build's image goes to the Artifact Registry repository in the same region."
  }
  assert {
    condition = (google_cloudbuild_trigger.image[0].service_account
    == "projects/sdd-test-project/serviceAccounts/sdd-builder@sdd-test-project.iam.gserviceaccount.com")
    error_message = "The trigger builds as its own sdd-builder identity, not Cloud Build's default one."
  }
}

run "the_builder_may_write_images_only_to_the_sdd_repository" {
  variables {
    enable_build_trigger     = true
    build_trigger_repository = "projects/sdd-test-project/locations/australia-southeast1/connections/sdd-github/repositories/sdd-sample"
  }
  assert {
    condition = (google_artifact_registry_repository_iam_member.builder_writes_images[0].repository == google_artifact_registry_repository.sdd.name
      && google_artifact_registry_repository_iam_member.builder_writes_images[0].role == "roles/artifactregistry.writer"
    && google_artifact_registry_repository_iam_member.builder_writes_images[0].member == "serviceAccount:sdd-builder@sdd-test-project.iam.gserviceaccount.com")
    error_message = "sdd-builder may push images to the sdd repository only (plan section 7.1)."
  }
  assert {
    condition = (google_project_iam_member.builder_writes_logs[0].role == "roles/logging.logWriter"
    && google_project_iam_member.builder_writes_logs[0].member == "serviceAccount:sdd-builder@sdd-test-project.iam.gserviceaccount.com")
    error_message = "sdd-builder may write its build log, which cloudbuild.yaml sends to Cloud Logging only."
  }
}

run "the_trigger_needs_a_connected_repository" {
  command = plan
  variables {
    enable_build_trigger = true
  }
  expect_failures = [var.build_trigger_repository]
}

run "a_repository_outside_australia_is_refused" {
  command = plan
  variables {
    enable_build_trigger     = true
    build_trigger_repository = "projects/sdd-test-project/locations/us-central1/connections/sdd-github/repositories/sdd-sample"
  }
  expect_failures = [var.build_trigger_repository]
}

run "the_repository_must_be_in_the_trigger_region" {
  command = plan
  variables {
    enable_build_trigger     = true
    build_trigger_repository = "projects/sdd-test-project/locations/australia-southeast2/connections/sdd-github/repositories/sdd-sample"
  }
  expect_failures = [google_cloudbuild_trigger.image]
}
