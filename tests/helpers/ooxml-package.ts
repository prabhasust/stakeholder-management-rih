// F-027: opens an Office file the way a test needs it. It does not use the hub's own writer: it reads the zip's central
// directory, parses every XML part strictly (jsdom) and checks the package rules of ECMA-376 part 2 (content types,
// relationships, required parts). Microsoft Office itself is not run, so this is not proof that Office opens a file.
import { crc32, inflateRawSync } from "node:zlib";
import { JSDOM } from "jsdom";

export type OfficeFormat = "xlsx" | "docx" | "pptx";

/** Part name (without the leading "/") to its text. */
export type OfficeParts = Map<string, string>;

const END_OF_DIRECTORY = 0x06054b50;
const DIRECTORY_ENTRY = 0x02014b50;
const LOCAL_ENTRY = 0x04034b50;

/** Every part of a zip package. Throws when the archive is not well formed or a checksum is wrong. */
export function partsOf(file: Buffer): OfficeParts {
  const end = file.length - 22;
  if (end < 0 || file.readUInt32LE(end) !== END_OF_DIRECTORY) throw new Error("No end of central directory.");
  const count = file.readUInt16LE(end + 10);
  const parts: OfficeParts = new Map();
  let at = file.readUInt32LE(end + 16);
  for (let index = 0; index < count; index += 1) {
    if (file.readUInt32LE(at) !== DIRECTORY_ENTRY) throw new Error("Bad central directory entry.");
    const method = file.readUInt16LE(at + 10);
    const checksum = file.readUInt32LE(at + 16);
    const packed = file.readUInt32LE(at + 20);
    const size = file.readUInt32LE(at + 24);
    const nameLength = file.readUInt16LE(at + 28);
    const name = file.toString("utf8", at + 46, at + 46 + nameLength);
    const local = file.readUInt32LE(at + 42);
    if (file.readUInt32LE(local) !== LOCAL_ENTRY) throw new Error(`Bad local header of ${name}.`);
    const start = local + 30 + file.readUInt16LE(local + 26) + file.readUInt16LE(local + 28);
    const raw = file.subarray(start, start + packed);
    const bytes = method === 8 ? inflateRawSync(raw) : raw;
    if (bytes.length !== size || crc32(bytes) !== checksum) throw new Error(`Wrong size or checksum of ${name}.`);
    if (parts.has(name)) throw new Error(`The part ${name} is there twice.`);
    parts.set(name, bytes.toString("utf8"));
    at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
  }
  return parts;
}

/** A part as an XML document. Throws when it is not well formed. */
export function xmlOf(parts: OfficeParts, name: string): Document {
  const text = parts.get(name);
  if (text === undefined) throw new Error(`No part ${name}.`);
  return new JSDOM(text, { contentType: "application/xml" }).window.document;
}

const elements = (node: Document | Element, localName: string): Element[] => [...node.getElementsByTagNameNS("*", localName)];

interface Relationship {
  id: string;
  type: string;
  target: string;
  external: boolean;
}

/** The relationships of a part ("" for the package's own), with each target as a part name. */
function relationshipsOf(parts: OfficeParts, part: string): Relationship[] {
  const slash = part.lastIndexOf("/");
  const folder = part.slice(0, slash + 1);
  const name = `${folder}_rels/${part.slice(slash + 1)}.rels`;
  if (!parts.has(name)) return [];
  return elements(xmlOf(parts, name), "Relationship").map((element) => ({
    id: element.getAttribute("Id")!,
    type: element.getAttribute("Type")!.split("/").pop()!,
    target: new URL(element.getAttribute("Target")!, `https://package.invalid/${folder}`).pathname.slice(1),
    external: element.getAttribute("TargetMode") === "External",
  }));
}

const MAIN_PART: Record<OfficeFormat, [string, string]> = {
  xlsx: ["xl/workbook.xml", "spreadsheetml.sheet.main+xml"],
  docx: ["word/document.xml", "wordprocessingml.document.main+xml"],
  pptx: ["ppt/presentation.xml", "presentationml.presentation.main+xml"],
};

function contentTypeProblems(parts: OfficeParts, format: OfficeFormat): string[] {
  const types = xmlOf(parts, "[Content_Types].xml");
  const defaults = new Set(elements(types, "Default").map((element) => element.getAttribute("Extension")));
  const overrides = new Map(elements(types, "Override").map((element) => [element.getAttribute("PartName")!.slice(1), element.getAttribute("ContentType")!]));
  const [main, mainType] = MAIN_PART[format];
  const untyped = [...parts.keys()].filter((name) => name !== "[Content_Types].xml" && !overrides.has(name) && !defaults.has(name.split(".").pop()!));
  return [
    ...untyped.map((name) => `no content type for ${name}`),
    ...[...overrides.keys()].filter((name) => !parts.has(name)).map((name) => `content type for missing part ${name}`),
    ...(overrides.get(main)?.endsWith(mainType) ? [] : [`main part ${main} has the wrong content type`]),
  ];
}

/** The relationships each format cannot do without: part, then the types it must point to. */
function requiredRelationships(parts: OfficeParts, format: OfficeFormat): Array<[string, string[]]> {
  const named = (pattern: RegExp) => [...parts.keys()].filter((name) => pattern.test(name));
  const root: [string, string[]] = ["", ["officeDocument", "core-properties", "custom-properties"]];
  if (format === "xlsx") return [root, ["xl/workbook.xml", ["worksheet", "styles"]]];
  if (format === "docx") return [root, ["word/document.xml", ["header", "footer", "styles"]]];
  return [
    root,
    ["ppt/presentation.xml", ["slideMaster", "slide", "theme"]],
    ...named(/^ppt\/slideMasters\/[^/]+\.xml$/).map((name): [string, string[]] => [name, ["slideLayout", "theme"]]),
    ...named(/^ppt\/slideLayouts\/[^/]+\.xml$/).map((name): [string, string[]] => [name, ["slideMaster"]]),
    ...named(/^ppt\/slides\/[^/]+\.xml$/).map((name): [string, string[]] => [name, ["slideLayout"]]),
  ];
}

function relationshipProblems(parts: OfficeParts, format: OfficeFormat): string[] {
  const owners = ["", ...[...parts.keys()].filter((name) => !name.endsWith(".rels"))];
  const broken = owners.flatMap((owner) => relationshipsOf(parts, owner)
    .filter((relationship) => relationship.external || !parts.has(relationship.target))
    .map((relationship) => `${owner || "package"}: ${relationship.external ? "external" : "missing"} target ${relationship.target}`));
  const missing = requiredRelationships(parts, format).flatMap(([owner, types]) => types
    .filter((type) => !relationshipsOf(parts, owner).some((relationship) => relationship.type === type))
    .map((type) => `${owner || "package"}: no ${type} relationship`));
  return [...broken, ...missing];
}

/** Every `r:id` a part's XML uses must be one of its relationships. */
function usedIdProblems(parts: OfficeParts): string[] {
  const RELATIONSHIPS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  return [...parts.keys()].filter((name) => name.endsWith(".xml") && name !== "[Content_Types].xml").flatMap((name) => {
    const known = new Set(relationshipsOf(parts, name).map((relationship) => relationship.id));
    const used = [...xmlOf(parts, name).getElementsByTagName("*")].map((element) => element.getAttributeNS(RELATIONSHIPS, "id"));
    return used.filter((id) => id && !known.has(id)).map((id) => `${name}: unknown relationship ${id}`);
  });
}

/** What is wrong with the package; an empty list for a file that passes every check here. */
export function packageProblems(file: Buffer, format: OfficeFormat): string[] {
  const parts = partsOf(file);
  for (const name of parts.keys()) if (name.endsWith(".xml") || name.endsWith(".rels")) xmlOf(parts, name);
  const active = [...parts.keys()].filter((name) => /vbaProject|oleObject|activeX|externalLink|embeddings|\.bin$/i.test(name));
  return [
    ...active.map((name) => `active or embedded part ${name}`),
    ...contentTypeProblems(parts, format), ...relationshipProblems(parts, format), ...usedIdProblems(parts),
  ];
}

// ----- what the file says -----

/** Every piece of text of every part: cells, paragraphs, headers, footers and document properties. */
export function allText(file: Buffer): string {
  const parts = partsOf(file);
  return [...parts.keys()].filter((name) => name.endsWith(".xml"))
    .flatMap((name) => [...xmlOf(parts, name).getElementsByTagName("*")]
      .filter((element) => element.children.length === 0)
      .map((element) => element.textContent ?? ""))
    .join("\n");
}

const textsIn = (element: Element) => elements(element, "t").map((text) => text.textContent ?? "").join("");
const rowsIn = (element: Element, row: string, cell: string) => elements(element, row).map((line) => elements(line, cell).map(textsIn));

export interface Section {
  title: string;
  /** The table's rows, the heading row first. Empty for a section with no table. */
  rows: string[][];
}

/** The titled tables of a file: a sheet, a heading with its table, or a slide each. */
export function sectionsOf(file: Buffer, format: OfficeFormat): Section[] {
  const parts = partsOf(file);
  if (format === "xlsx") return sheetsOf(parts);
  if (format === "docx") {
    const body = elements(xmlOf(parts, "word/document.xml"), "body")[0];
    const sections: Section[] = [];
    for (const block of [...body.children]) {
      if (elements(block, "pStyle")[0]?.getAttribute("w:val") === "Heading1") sections.push({ title: textsIn(block), rows: [] });
      if (block.localName === "tbl" && sections.length > 0) sections[sections.length - 1].rows = rowsIn(block, "tr", "tc");
    }
    return sections;
  }
  return slideNames(parts).map((name) => {
    const slide = xmlOf(parts, name).documentElement;
    const title = elements(slide, "sp").find((shape) => elements(shape, "cNvPr")[0]?.getAttribute("name") === "Title");
    return { title: title ? textsIn(title) : "", rows: rowsIn(slide, "tr", "tc") };
  });
}

/** The slide parts in the order the presentation shows them. */
export function slideNames(parts: OfficeParts): string[] {
  const targets = new Map(relationshipsOf(parts, "ppt/presentation.xml").map((relationship) => [relationship.id, relationship.target]));
  return elements(xmlOf(parts, "ppt/presentation.xml"), "sldId").map((slide) => targets.get(slide.getAttribute("r:id")!)!);
}

/** A workbook's sheets by name. A number cell holds `<v>`, a text cell an inline string. */
function sheetsOf(parts: OfficeParts): Section[] {
  const targets = new Map(relationshipsOf(parts, "xl/workbook.xml").map((relationship) => [relationship.id, relationship.target]));
  return elements(xmlOf(parts, "xl/workbook.xml"), "sheet").map((sheet) => ({
    title: sheet.getAttribute("name")!,
    rows: elements(xmlOf(parts, targets.get(sheet.getAttribute("r:id")!)!), "row")
      .map((row) => elements(row, "c").map((cell) => elements(cell, "v")[0]?.textContent ?? textsIn(cell))),
  }));
}

/** The text of the headers and footers, one entry for each page template, sheet or slide. */
export function headersAndFooters(file: Buffer, format: OfficeFormat): Array<{ where: string; header: string; footer: string }> {
  const parts = partsOf(file);
  const textOf = (element: Element | undefined) => element?.textContent ?? "";
  if (format === "xlsx") {
    return [...parts.keys()].filter((name) => name.startsWith("xl/worksheets/") && name.endsWith(".xml")).map((name) => {
      const sheet = xmlOf(parts, name).documentElement;
      return { where: name, header: textOf(elements(sheet, "oddHeader")[0]), footer: textOf(elements(sheet, "oddFooter")[0]) };
    });
  }
  if (format === "docx") {
    const target = (type: string) => relationshipsOf(parts, "word/document.xml").find((relationship) => relationship.type === type)!.target;
    return [{ where: "document", header: textsIn(xmlOf(parts, target("header")).documentElement), footer: textsIn(xmlOf(parts, target("footer")).documentElement) }];
  }
  return slideNames(parts).map((name) => {
    const shapes = elements(xmlOf(parts, name).documentElement, "sp");
    const named = (wanted: string) => shapes.find((shape) => elements(shape, "cNvPr")[0]?.getAttribute("name") === wanted);
    const header = named("Header");
    const footer = named("Footer");
    return { where: name, header: header ? textsIn(header) : "", footer: footer ? textsIn(footer) : "" };
  });
}

/** One custom document property, such as `srih.sensitivity`. */
export function customProperty(file: Buffer, name: string): string | undefined {
  const parts = partsOf(file);
  return elements(xmlOf(parts, "docProps/custom.xml"), "property")
    .find((property) => property.getAttribute("name") === name)?.textContent ?? undefined;
}
