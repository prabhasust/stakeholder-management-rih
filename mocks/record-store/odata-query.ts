// The OData subset the contract declares: `$select`, `$filter` (eq, ne, gt, ge, lt, le, and, or,
// contains, any() on links, and F-014's In, Above and Under), page size, the skip cursor and the `Prefer` options
// (FR-002, FR-030, NFR-DAT-10, SIM-M365-01). Anything else is refused, as the real service refuses
// what it does not understand, so a connector that strays outside the subset fails in simulated mode.
import type { ColumnValues } from "./store";

/** A request the mock cannot read; the HTTP layer answers it with 400. */
export class QueryError extends Error {}

export const MAX_PAGE_SIZE = 100;
const COLUMN_NAME = /^[a-z_0-9@.]+$/;
const COMPARISONS = ["eq", "ne", "gt", "ge", "lt", "le"] as const;
type Comparison = (typeof COMPARISONS)[number];
type Literal = string | number | boolean | null;

export interface FilterContext {
  /** The links of an artefact the caller may see, for `srih_links/any(...)`. */
  linksOf(row: ColumnValues): ColumnValues[];
  /**
   * F-014: the ids of every ancestor (`Above`) or descendant (`Under`) of an organisation, whether or not the caller
   * may see them. The caller's row rule is applied after the filter, so a hidden level is left out of the reply but
   * a visible level beyond it is still found.
   */
  hierarchyOf?(direction: "Above" | "Under", id: string): ReadonlySet<string>;
  /** F-016: the rows on a many-to-many relationship of a row (an interaction's topics), for `<navigation>/any(...)`. */
  relatedOf?(navigation: string, row: ColumnValues): ColumnValues[];
}

/** F-014: the most values `Microsoft.Dynamics.CRM.In` takes (CR-F014-01 F). */
export const MAX_IN_VALUES = 100;
const HIERARCHY_FUNCTIONS = ["Microsoft.Dynamics.CRM.Above", "Microsoft.Dynamics.CRM.Under"];
const IN_FUNCTION = "Microsoft.Dynamics.CRM.In";
/** The topics relationship of an interaction (F-016) and of a document (F-024); both are filtered with `<navigation>/any(...)`. */
const RELATED_TOPICS = ["srih_interaction_topic", "srih_document_topic"];
export type RowPredicate = (row: ColumnValues, context: FilterContext) => boolean;

/** Reads `$select`. It is always sent (MS-10), so a missing one is a bad request. */
export function parseSelect(text: string | null): string[] {
  const columns = (text ?? "").split(",").filter((column) => column !== "");
  if (columns.length === 0) throw new QueryError("$select is required");
  if (columns.some((column) => !COLUMN_NAME.test(column))) throw new QueryError("$select names a column in a form the service does not accept");
  return columns;
}

export interface PreferOptions {
  pageSize: number;
  trackChanges: boolean;
}

/** Reads the `Prefer` header: `odata.maxpagesize=1..100` and `odata.track-changes`. */
export function parsePrefer(header: string | undefined): PreferOptions {
  const sent = header ?? "";
  const requested = Number(/odata\.maxpagesize=(\d+)/.exec(sent)?.[1] ?? MAX_PAGE_SIZE);
  return {
    pageSize: Math.min(Math.max(requested, 1), MAX_PAGE_SIZE),
    trackChanges: sent.includes("odata.track-changes"),
  };
}

/** Reads a `$skiptoken` or `$deltatoken` (both are counts here); a missing one is zero. */
export function parseCounterToken(text: string | null): number {
  if (text === null) return 0;
  if (!/^\d{1,9}$/.test(text)) throw new QueryError("The token is not one this service issued");
  return Number(text);
}

export interface Page<T> {
  items: T[];
  /** The skip value of the next page; absent on the last page. */
  nextSkip?: number;
}

export function paginate<T>(items: readonly T[], skip: number, pageSize: number): Page<T> {
  const end = skip + pageSize;
  return { items: items.slice(skip, end), nextSkip: end < items.length ? end : undefined };
}

/** Replaces one parameter of a raw query string and keeps the others exactly as the caller sent them. */
export function withQueryParameter(rawQuery: string, name: string, value: string): string {
  const kept = rawQuery.split("&").filter((part) => part !== "" && !part.startsWith(`${name}=`));
  return [...kept, `${name}=${encodeURIComponent(value)}`].join("&");
}

/** Removes parameters from a raw query string. */
export function withoutQueryParameters(rawQuery: string, names: readonly string[]): string {
  return rawQuery.split("&").filter((part) => part !== "" && !names.some((name) => part.startsWith(`${name}=`))).join("&");
}

// A word is a column name, a number, a guid or one of the keywords; a quoted text keeps its quotes. F-016: a UTC
// date-time written without quotes, as Dataverse writes it, is one word (its colons are not separators).
const TOKEN = /\s*('(?:[^']|'')*'|\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z|[(),:/=[\]]|[A-Za-z0-9_.@$-]+)/y;

function tokenize(text: string): string[] {
  const tokens: string[] = [];
  let position = 0;
  while (position < text.length) {
    TOKEN.lastIndex = position;
    const match = TOKEN.exec(text);
    if (!match) {
      if (text.slice(position).trim() === "") break;
      throw new QueryError("The $filter cannot be read");
    }
    tokens.push(match[1]);
    position = TOKEN.lastIndex;
  }
  return tokens;
}

function toLiteral(token: string): Literal {
  if (token.startsWith("'")) return token.slice(1, -1).replaceAll("''", "'");
  if (token === "true") return true;
  if (token === "false") return false;
  if (token === "null") return null;
  if (/^-?\d+(\.\d+)?$/.test(token)) return Number(token);
  // An unquoted guid, as the contract's role filter sends it.
  return token;
}

const UTC_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

// Text compares without regard to case, as the real service does. F-016: a UTC date-time is compared as the instant it
// names, so `...:00Z` and `...:00.000Z` are equal and sort together, as the real service's date-times do.
function normalise(value: unknown): unknown {
  if (typeof value !== "string") return value;
  if (UTC_DATE_TIME.test(value) && !Number.isNaN(Date.parse(value))) return new Date(value).toISOString().toLowerCase();
  return value.toLowerCase();
}

// Negative, zero or positive; nothing when the two are not both numbers or both texts.
function orderOf(a: unknown, b: unknown): number | undefined {
  if (typeof a === "number" && typeof b === "number") return a - b;
  // F-016: by character code, the same order `$orderby` uses (compareSortValues), so a keyset filter built from the
  // last row of a page (`gt`, `lt`) agrees with the sort and no row is repeated or missed.
  if (typeof a === "string" && typeof b === "string") return a === b ? 0 : a < b ? -1 : 1;
  return undefined;
}

function compare(left: unknown, comparison: Comparison, right: Literal): boolean {
  const a = normalise(left ?? null);
  const b = normalise(right);
  if (comparison === "eq") return a === b;
  if (comparison === "ne") return a !== b;
  const order = orderOf(a, b);
  if (order === undefined) return false;
  if (comparison === "gt") return order > 0;
  if (comparison === "ge") return order >= 0;
  if (comparison === "lt") return order < 0;
  return order <= 0;
}

// Recursive descent over the tokens; each method returns a predicate, so reading the filter and
// applying it are separate steps and a bad filter is refused before any row is looked at.
class FilterParser {
  private position = 0;

  public constructor(private readonly tokens: string[]) {}

  public parse(): RowPredicate {
    const predicate = this.parseOr();
    if (this.position < this.tokens.length) throw new QueryError("The $filter has text after the end of the expression");
    return predicate;
  }

  private peek(): string | undefined {
    return this.tokens[this.position];
  }

  private take(): string {
    const token = this.tokens[this.position];
    if (token === undefined) throw new QueryError("The $filter ends too soon");
    this.position += 1;
    return token;
  }

  private expect(token: string): void {
    if (this.take() !== token) throw new QueryError(`The $filter expected "${token}"`);
  }

  private parseOr(): RowPredicate {
    const operands = [this.parseAnd()];
    while (this.peek() === "or") {
      this.take();
      operands.push(this.parseAnd());
    }
    return (row, context) => operands.some((operand) => operand(row, context));
  }

  private parseAnd(): RowPredicate {
    const operands = [this.parseTerm()];
    while (this.peek() === "and") {
      this.take();
      operands.push(this.parseTerm());
    }
    return (row, context) => operands.every((operand) => operand(row, context));
  }

  private parseTerm(): RowPredicate {
    const word = this.take();
    if (word === "(") {
      const inner = this.parseOr();
      this.expect(")");
      return inner;
    }
    if (word === "contains" && this.peek() === "(") return this.parseContains();
    if (word === IN_FUNCTION && this.peek() === "(") return this.parseIn();
    if (HIERARCHY_FUNCTIONS.includes(word) && this.peek() === "(") return this.parseHierarchy(word.endsWith("Above") ? "Above" : "Under");
    if (this.peek() !== "/") return this.parseComparison(word);
    this.take();
    const next = this.take();
    // `srih_links/any(...)` starts a collection test; `link/column` inside it names a link's column.
    return next === "any" ? this.parseAny(word) : this.parseComparison(next);
  }

  private parseComparison(column: string): RowPredicate {
    const operator = this.take();
    if (!(COMPARISONS as readonly string[]).includes(operator)) throw new QueryError(`The $filter operator "${operator}" is not supported`);
    const literal = toLiteral(this.take());
    return (row) => compare(row[column], operator as Comparison, literal);
  }

  private parseContains(): RowPredicate {
    this.expect("(");
    const column = this.take();
    this.expect(",");
    const wanted = String(toLiteral(this.take())).toLowerCase();
    this.expect(")");
    return (row) => {
      const value = row[column];
      return typeof value === "string" && value.toLowerCase().includes(wanted);
    };
  }

  /** Reads `Name='value'` inside a function call and returns the value's token. */
  private namedArgument(name: string): string {
    if (this.take() !== name) throw new QueryError(`The $filter function expected ${name}`);
    this.expect("=");
    return this.take();
  }

  /** `Microsoft.Dynamics.CRM.In(PropertyName='column',PropertyValues=['a','b'])`: 1 to 100 values. */
  private parseIn(): RowPredicate {
    this.expect("(");
    const column = String(toLiteral(this.namedArgument("PropertyName")));
    this.expect(",");
    if (this.namedArgument("PropertyValues") !== "[") throw new QueryError("PropertyValues must be a list");
    const values: Literal[] = [];
    while (this.peek() !== "]") {
      if (values.length > 0) this.expect(",");
      values.push(toLiteral(this.take()));
    }
    this.expect("]");
    this.expect(")");
    if (values.length < 1 || values.length > MAX_IN_VALUES) throw new QueryError(`In takes 1 to ${MAX_IN_VALUES} values.`);
    // The values are sent as quoted text, so an option number or a flag is compared as its text.
    const wanted = new Set(values.map((value) => String(normalise(value))));
    return (row) => row[column] !== undefined && row[column] !== null && wanted.has(String(normalise(row[column])));
  }

  /** `Microsoft.Dynamics.CRM.Above|Under(PropertyName='accountid',PropertyValue='<id>')`, on organisations only. */
  private parseHierarchy(direction: "Above" | "Under"): RowPredicate {
    this.expect("(");
    const column = String(toLiteral(this.namedArgument("PropertyName")));
    this.expect(",");
    const start = String(toLiteral(this.namedArgument("PropertyValue"))).toLowerCase();
    this.expect(")");
    if (column !== "accountid") throw new QueryError(`${direction} is supported on accountid only`);
    return (row, context) => {
      if (!context.hierarchyOf) throw new QueryError(`${direction} is supported on accounts only`);
      return context.hierarchyOf(direction, start).has(String(row.accountid));
    };
  }

  private parseAny(collection: string): RowPredicate {
    if (collection !== "srih_links" && !RELATED_TOPICS.includes(collection)) throw new QueryError("any() is supported on srih_links, srih_interaction_topic and srih_document_topic only");
    this.expect("(");
    this.take();
    this.expect(":");
    const inner = this.parseOr();
    this.expect(")");
    return (row, context) => {
      const members = collection === "srih_links" ? context.linksOf(row) : (context.relatedOf?.(collection, row) ?? []);
      return members.some((member) => inner(member, context));
    };
  }
}

// ----- $orderby (F-013 CR-F013-01) -----

export type SortDirection = "asc" | "desc";

export interface OrderBy {
  column: string;
  direction: SortDirection;
  /** F-016: a second sort column, used when the first two rows are equal. */
  then?: { column: string; direction: SortDirection };
}

const ORDER_BY = /^([a-z_0-9]+) (asc|desc)(?:,([a-z_0-9]+) (asc|desc))?,([a-z_0-9]+) asc$/;

/**
 * Reads the `$orderby` forms the contract allows: one or two `<column> <asc|desc>` terms, then `<id column> asc`. The
 * id comes last so no row appears on two pages. Any other form is refused, as the mock refuses all OData it does not copy.
 */
export function parseOrderBy(text: string, idColumn: string): OrderBy {
  const match = ORDER_BY.exec(text);
  if (!match || match[5] !== idColumn) throw new QueryError(`$orderby must be '<column> asc|desc[,<column> asc|desc],${idColumn} asc'.`);
  const then = match[3] ? { column: match[3], direction: match[4] as SortDirection } : undefined;
  return { column: match[1], direction: match[2] as SortDirection, ...(then ? { then } : {}) };
}

/**
 * The store's order of two values: nothing (null) is lowest, numbers by size, true after false, text without regard
 * to case by character code. Exported because the framework answer key states the expected order by this same rule.
 */
export function compareSortValues(left: unknown, right: unknown): number {
  const a = normalise(left ?? null);
  const b = normalise(right ?? null);
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return a ? 1 : -1;
  return String(a) < String(b) ? -1 : 1;
}

/** Sorts rows by one column (and a second, when given), then by the id ascending, so the order is total and pages never overlap. */
export function sortRows<T>(rows: readonly T[], valueOf: (row: T, column: string) => unknown, orderBy: OrderBy, idColumn: string): T[] {
  const signOf = (direction: SortDirection): number => (direction === "asc" ? 1 : -1);
  const byColumn = (first: T, second: T, column: string, direction: SortDirection): number =>
    signOf(direction) * compareSortValues(valueOf(first, column), valueOf(second, column));
  return [...rows].sort((first, second) =>
    byColumn(first, second, orderBy.column, orderBy.direction)
    || (orderBy.then ? byColumn(first, second, orderBy.then.column, orderBy.then.direction) : 0)
    || compareSortValues(String(valueOf(first, idColumn)), String(valueOf(second, idColumn))));
}

/** Reads a `$filter`. Throws QueryError for anything outside the subset. */
export function parseFilter(text: string): RowPredicate {
  return new FilterParser(tokenize(text)).parse();
}
