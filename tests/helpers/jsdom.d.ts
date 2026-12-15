// F-027: jsdom ships no types. Only what `ooxml-package.ts` uses is declared: parsing a string as XML.
declare module "jsdom" {
  export class JSDOM {
    constructor(text: string, options: { contentType: "application/xml" });
    window: { document: Document };
  }
}
