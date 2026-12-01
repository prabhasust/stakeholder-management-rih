// Local type declaration for the two js-yaml names F-043 uses, so @types/js-yaml is not added (ADR-001).
declare module "js-yaml" {
  /** A js-yaml schema object. Only passed back to `load`, never opened. */
  export interface Schema {
    readonly __schema: true;
  }

  /** YAML restricted to the JSON types: no custom tags, so no code can be built from a file. */
  export const JSON_SCHEMA: Schema;

  /** Parses one YAML document; throws a YAMLException on a syntax error or an unknown tag. */
  export function load(text: string, options?: { schema?: Schema }): unknown;
}
