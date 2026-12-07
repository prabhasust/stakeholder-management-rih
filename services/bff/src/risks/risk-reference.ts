// F-023 T031 (FR-004, FR-015, FR-023): the reference rows the risk register reads as the signed-in user: the risk
// categories, the roles a link may have, and the risk matrix setting.
import { RISK_CATEGORY_PARENT, type ReferenceValueRef } from "../register/reference-values";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { MATRIX_SETTING_KEY, parseStoredMatrix, type RiskMatrix } from "./rating-bands";

/** The role a link has, as a view shows it (contract RoleRef). */
export interface RoleRef { id: string; name: string; retired: boolean; side: "stakeholder" | "client" }

/** The matrix and the version of its setting row; both null when there is no matrix to trust. */
export interface MatrixSetting { matrix: RiskMatrix | null; version: string | null }

const textOf = (value: unknown) => (typeof value === "string" ? value : "");
const byName = (first: { name: string; id: string }, second: { name: string; id: string }) =>
  first.name.localeCompare(second.name) || first.id.localeCompare(second.id);

/** Every risk category, active and retired: the rows under the "Risk category" parent. */
export async function riskCategoriesOf(reader: RegisterReader): Promise<ReadResult<ReferenceValueRef[]>> {
  const read = await reader.listAll("category", { fields: ["name", "parent", "active"] });
  if (!read.ok) return read;
  const parent = read.value.rows.find((row) => !row.parent && row.name === RISK_CATEGORY_PARENT);
  const values = read.value.rows
    .filter((row) => parent !== undefined && row.parent === parent.id)
    .map((row) => ({ id: row.id, name: textOf(row.name), retired: row.active === false }));
  return { ok: true, value: values.sort(byName) };
}

export async function rolesOf(reader: RegisterReader): Promise<ReadResult<RoleRef[]>> {
  const read = await reader.listAll("role", { fields: ["name", "side", "active"] });
  if (!read.ok) return read;
  const values = read.value.rows.map((row): RoleRef => ({
    id: row.id, name: textOf(row.name), retired: row.active === false, side: row.side === "client" ? "client" : "stakeholder",
  }));
  return { ok: true, value: values.sort(byName) };
}

/**
 * The matrix alone, for the lists, which need no version. It is taken from the settings the request has already read
 * for its access decision, so a list costs no further store call.
 */
export async function matrixInUse(reader: RegisterReader): Promise<RiskMatrix | null> {
  return parseStoredMatrix(await reader.settingText(MATRIX_SETTING_KEY));
}

export async function matrixSettingOf(reader: RegisterReader): Promise<ReadResult<MatrixSetting>> {
  const read = await reader.listAll("setting", { where: { key: MATRIX_SETTING_KEY }, fields: ["key", "value"] });
  if (!read.ok) return read;
  const row = read.value.rows[0];
  const matrix = parseStoredMatrix(row === undefined ? undefined : textOf(row.value));
  return { ok: true, value: { matrix, version: matrix === null ? null : String(row.version) } };
}
