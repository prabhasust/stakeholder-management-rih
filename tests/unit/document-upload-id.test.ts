// F-024 T021 (FR-005; SIM-CON-04; ADR-F024-06, research R-05): two uploads are the same upload when the same signed-in
// user sends the same file content under the same title to the same parent. The id is a UUID version 5, so a retry
// (even after a restart) names the same file and the same record. Changing any one of the four changes the id.
import { describe, expect, it } from "vitest";
import { uploadIdOf, type UploadIdInput } from "../../services/bff/src/documents/upload-id";

const USER = "11111111-1111-4111-8111-111111111111";
const PARENT = "22222222-2222-4222-8222-222222222222";

const base = (): UploadIdInput => ({
  userObjectId: USER, parentTable: "srih_interaction", parentRecord: PARENT, title: "Reply to the minister", content: Buffer.from("synthetic letter text"),
});

describe("fr_005 the upload id", () => {
  it("is the same for the same user, parent, title and content", () => {
    expect(uploadIdOf(base())).toBe(uploadIdOf(base()));
  });

  it("is a UUID version 5 with the RFC variant", () => {
    expect(uploadIdOf(base())).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("differs when the signed-in user differs", () => {
    expect(uploadIdOf({ ...base(), userObjectId: "33333333-3333-4333-8333-333333333333" })).not.toBe(uploadIdOf(base()));
  });

  it("differs when the parent record differs, and when the parent kind differs", () => {
    expect(uploadIdOf({ ...base(), parentRecord: "44444444-4444-4444-8444-444444444444" })).not.toBe(uploadIdOf(base()));
    expect(uploadIdOf({ ...base(), parentTable: "srih_risk" })).not.toBe(uploadIdOf(base()));
  });

  it("differs when the title differs", () => {
    expect(uploadIdOf({ ...base(), title: "Reply to the minister 2" })).not.toBe(uploadIdOf(base()));
  });

  it("differs when the content changes by one byte", () => {
    expect(uploadIdOf({ ...base(), content: Buffer.from("synthetic letter texu") })).not.toBe(uploadIdOf(base()));
  });

  it("does not let a separator in the title make two different uploads look the same", () => {
    const a = uploadIdOf({ ...base(), title: "a|b", content: Buffer.from("c") });
    const b = uploadIdOf({ ...base(), title: "a", content: Buffer.from("b|c") });
    expect(a).not.toBe(b);
  });
});
