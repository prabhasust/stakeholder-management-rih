// Small readers over a compiled template, shared by the structural suites.
import { ArmNode, ArmResource, ArmTemplate, allResources, everyObject, textOf } from "./compile-template";

/** The module deployments, by the deployment name given in the entry template. */
export function deploymentNamed(template: ArmTemplate, name: string): ArmResource | undefined {
  return allResources(template).find((resource) => resource.type === "Microsoft.Resources/deployments" && resource.name === name);
}

/** The literal value an entry template passes to a module parameter, or undefined when it is an expression. */
export function passedValue(deployment: ArmResource | undefined, parameter: string): unknown {
  const parameters = deployment?.properties?.parameters as { [name: string]: { value?: unknown } } | undefined;
  return parameters?.[parameter]?.value;
}

/** The compiled text of one module deployment, including the module's own template. */
export function textOfDeployment(template: ArmTemplate, name: string): string {
  const deployment = deploymentNamed(template, name);
  return deployment ? JSON.stringify(deployment) : "";
}

/** The module's own compiled template, so a test can read its variables. */
export function nestedTemplate(template: ArmTemplate, name: string): ArmTemplate | undefined {
  return deploymentNamed(template, name)?.properties?.template as ArmTemplate | undefined;
}

export interface RoleGrant {
  resource: ArmResource;
  /** The role definition GUID, lower case, read from the module's variables (Bicep compiles `var x = '<guid>'` to `variables('x')`). */
  roleId: string;
}

/** The role assignments of one module deployment, each with the role it grants. */
export function roleGrantsIn(template: ArmTemplate, deploymentName: string): RoleGrant[] {
  const module = nestedTemplate(template, deploymentName);
  if (!module) return [];
  const variables = (module.variables ?? {}) as { [name: string]: unknown };
  return allResources(module)
    .filter((resource) => resource.type.toLowerCase() === "microsoft.authorization/roleassignments")
    .map((resource) => {
      const variable = /variables\('(\w+)'\)/.exec(JSON.stringify(resource.properties?.roleDefinitionId))?.[1];
      return { resource, roleId: String(variable ? variables[variable] : "").toLowerCase() };
    });
}

export function typesOf(template: ArmTemplate): string[] {
  return allResources(template).map((resource) => resource.type);
}

/** Every role definition id (a GUID) named in a text, lower case. */
export function roleIdsIn(text: string): string[] {
  return [...new Set((text.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi) ?? []).map((id) => id.toLowerCase()))];
}

export const ROLE = {
  keyVaultSecretsUser: "4633458b-17de-408a-b874-0445c86b69e6",
  acrPull: "7f951dda-4ed3-4680-a7ca-43fe172d538d",
  reader: "acdd72a7-3385-48ef-bd42-f606fba81ae7",
  logAnalyticsReader: "73c42c96-874c-492b-b04d-ab87d138a893",
  contributor: "b24988ac-6180-42a0-ab88-20f7382dd24c",
  roleBasedAccessControlAdministrator: "f58310d9-a9f6-439a-9e8d-f62e7b41a168",
};

export function objectsWithKey(value: unknown, key: string): ArmNode[] {
  return [...everyObject(value)].filter((object) => key in object);
}

export { textOf };
