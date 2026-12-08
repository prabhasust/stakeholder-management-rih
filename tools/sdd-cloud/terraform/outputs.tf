# What sdd-cloud and the owner need after an apply. No output holds a secret value.

output "state_bucket" {
  description = "The state bucket's name."
  value       = google_storage_bucket.state.name
}

output "image_repository" {
  description = "Where the image build pushes the sdd-cloud image."
  value       = "${google_artifact_registry_repository.sdd.location}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.sdd.repository_id}"
}

output "step_job" {
  description = "The heavy step job's name, or null while create_jobs is false."
  value       = one(google_cloud_run_v2_job.step[*].name)
}

output "agent_service_account" {
  description = "The identity the step job runs as."
  value       = google_service_account.agent.email
}

output "credential_secret" {
  description = "The secret to add the credential to, or null in vertex mode."
  value       = one(google_secret_manager_secret.credential[*].secret_id)
}
