# pr gate feedback #3

Fix scripts/start-local.ts: catch an exception thrown by a placeholder, report that placeholder as failed, continue with the remaining placeholders, and return an overall failure. Add a test proving that a placeholder which throws does not stop the loop. In tests/unit/foundation-placeholders.test.ts replace the second test with direct checks that the feature files hold only synthetic, real-data-free content, or remove it if the first test already covers that. Do not change AGENTS.md, governance/ or prompts/.
