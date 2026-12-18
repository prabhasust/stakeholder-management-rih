// F-027 (FR-017, FR-018; ADR-F027-03): the parts every Office file has (ECMA-376 part 2): the list of content types, the
// relationships between parts and the document properties, with the sensitivity marking among them. Only the parts a
// writer lists go in, so a file holds no macro, external link or embedded object (threat X-02).
import type { Marking } from "../export-content";
import { zipOf } from "./zip";

export interface Part {
  /** The part's name in the package, with no leading "/". */
  name: string;
  contentType: string;
  xml: string;
}

export interface Relationship {
  id: string;
  /** The last piece of the relationship type, such as "slide". */
  type: string;
  /** Relative to the folder of the part that holds the relationship. */
  target: string;
}

const DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PACKAGE_NAMESPACE = "http://schemas.openxmlformats.org/package/2006";
export const RELATIONSHIPS_NAMESPACE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const RELATIONSHIPS_TYPE = "application/vnd.openxmlformats-package.relationships+xml";

// Characters XML 1.0 cannot hold at all, escaped or not.
const NOT_IN_XML = /[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/gu;
const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

/** Text that is safe inside an element or a quoted attribute. */
export function escapeXml(text: string): string {
  return text.replace(NOT_IN_XML, "").replace(/[&<>"']/g, (character) => ENTITIES[character]);
}

export const xml = (body: string): string => `${DECLARATION}${body}`;

/** The `.rels` part of one part's relationships. */
export function relationshipsPart(name: string, relationships: readonly Relationship[]): Part {
  const items = relationships.map(({ id, type, target }) => {
    const base = type === "core-properties" ? `${PACKAGE_NAMESPACE}/relationships/metadata` : RELATIONSHIPS_NAMESPACE;
    return `<Relationship Id="${id}" Type="${base}/${type}" Target="${target}"/>`;
  });
  return {
    name, contentType: RELATIONSHIPS_TYPE,
    xml: xml(`<Relationships xmlns="${PACKAGE_NAMESPACE}/relationships">${items.join("")}</Relationships>`),
  };
}

export interface DocumentProperties {
  title: string;
  sensitivity: Marking;
}

function propertyParts({ title, sensitivity }: DocumentProperties): Part[] {
  const core = `<cp:coreProperties xmlns:cp="${PACKAGE_NAMESPACE}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">`
    + `<dc:title>${escapeXml(title)}</dc:title></cp:coreProperties>`;
  // The format id is the fixed one of every user-defined property; ids start at 2.
  const custom = '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" '
    + 'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">'
    + '<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="2" name="srih.sensitivity">'
    + `<vt:lpwstr>${sensitivity}</vt:lpwstr></property></Properties>`;
  return [
    { name: "docProps/core.xml", contentType: "application/vnd.openxmlformats-package.core-properties+xml", xml: xml(core) },
    { name: "docProps/custom.xml", contentType: "application/vnd.openxmlformats-officedocument.custom-properties+xml", xml: xml(custom) },
  ];
}

/**
 * The whole file.
 * @param mainPart the part an application opens first, such as "word/document.xml"
 * @param parts the format's own parts, relationship parts included
 */
export function officePackage(mainPart: string, parts: readonly Part[], properties: DocumentProperties): Buffer {
  const root = relationshipsPart("_rels/.rels", [
    { id: "rId1", type: "officeDocument", target: mainPart },
    { id: "rId2", type: "core-properties", target: "docProps/core.xml" },
    { id: "rId3", type: "custom-properties", target: "docProps/custom.xml" },
  ]);
  const all = [root, ...parts, ...propertyParts(properties)];
  const overrides = all.filter((part) => part.contentType !== RELATIONSHIPS_TYPE)
    .map((part) => `<Override PartName="/${part.name}" ContentType="${part.contentType}"/>`);
  const types = xml(`<Types xmlns="${PACKAGE_NAMESPACE}/content-types"><Default Extension="rels" ContentType="${RELATIONSHIPS_TYPE}"/>`
    + `<Default Extension="xml" ContentType="application/xml"/>${overrides.join("")}</Types>`);
  return zipOf([{ name: "[Content_Types].xml", content: types }, ...all.map((part) => ({ name: part.name, content: part.xml }))]);
}
