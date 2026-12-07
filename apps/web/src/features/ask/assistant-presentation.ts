// The assistant's name and icon, one pair wherever the assistant appears: the pane's heading in the browser and in
// Teams (F-028 FR-017; FS §9.8: the same name and icon everywhere). A test (T-CONF-04) fails if `name` differs from
// `presentation.name` in the assistant configuration file (the `assistant` folder at the repository root).
export const ASSISTANT_PRESENTATION: { readonly name: string; readonly icon: "ai" } = {
  // PROPOSAL: "Hub assistant"; the client's own wording is a later setting (data-model §8).
  name: "Hub assistant",
  icon: "ai",
};
