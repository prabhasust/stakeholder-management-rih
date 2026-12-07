# The hub assistant's configuration

`hub-assistant.configuration.yaml` is the reviewed statement of what the hub's assistant is told, what it may draw on and what
it may do (F-028, ADR-F028-02). Its shape is fixed by
`specs/028-ask-in-plain-english/contracts/assistant-configuration.schema.json`.

## What nothing here does

- **No code loads this file.** No file under `apps/`, `services/`, `connectors/` or `mocks/` reads it. A test fails if one does (T-CONF-05).
- **Nothing here is sent to a tenant.** The repository never signs in to one. A person does the loading.
- **It holds no client value, address or record data.**

## How a person loads it in the sandbox

1. Open the sandbox agent in Copilot Studio (the UST tenant or a vendor test system, never a client's).
2. Go field by field through the file. For each one, set the agent to match: instructions, the three topics, the allowed system topics, knowledge sources, excluded columns, record filters, tools, actions and connectors off, web search off, the model's own knowledge off, cross-region off, transcript retention.
3. For each field, record the vendor setting you used and the page of the documentation it rests on under `vendorSettings`. Add a new version and a changelog row.
4. Record the model's name and where it processes data. Set `processingLocation` to `Australia` only with evidence, and name that evidence in `recordedBy`.
5. Compare the loaded agent with the file, field by field, and run the checks listed in `specs/028-ask-in-plain-english/sandbox-handoff.md`.

## Changing the file

Edit it, raise the version, and add a row to `CHANGELOG.md` with the new SHA-256. A test checks that the newest row matches the file.
