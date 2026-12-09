# The identity the step job runs as, and what it may touch (plan section 7.1).
# Bindings sit on the bucket and the secret, not the project, so the agent reaches nothing else.
# It has no permission to run, change or cancel jobs.

resource "google_service_account" "agent" {
  account_id   = "sdd-agent"
  display_name = "sdd-cloud step jobs"
  description  = "Runs sdd-step. Reads and writes the state bucket and reads the credential secret only."

  depends_on = [google_project_service.api]
}

resource "google_storage_bucket_iam_member" "agent_uses_state_objects" {
  bucket = google_storage_bucket.state.name
  role   = "roles/storage.objectUser"
  member = google_service_account.agent.member
}

resource "google_secret_manager_secret_iam_member" "agent_reads_credential" {
  count     = length(google_secret_manager_secret.credential)
  secret_id = google_secret_manager_secret.credential[0].id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.agent.member
}

# Vertex AI grants work only at project level: there is no per-model resource to bind to.
resource "google_project_iam_member" "agent_uses_vertex" {
  count   = var.auth_mode == "vertex" ? 1 : 0
  project = var.project_id
  role    = "roles/aiplatform.user"
  member  = google_service_account.agent.member
}
