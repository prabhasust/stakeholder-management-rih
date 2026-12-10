// F-021 T099 (CR-F021-04; FR-017): the navigation item `my-commitments` is built and titled "Commitments" with its path
// unchanged, and the commitment pages own the addresses under it, so a commitment address resolves to them.
import { afterEach, describe, expect, it } from "vitest";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue";
import { registerCommitmentPages } from "../../apps/web/src/features/commitments/commitment-registrations";
import { commitmentPageOf } from "../../apps/web/src/features/commitments/commitment-paths";
import { featurePageOf, subPathOwners } from "../../apps/web/src/shared/shell/feature-pages";

const removers: Array<() => void> = [];
afterEach(() => { while (removers.length > 0) removers.pop()!(); });

describe("T099 the Commitments navigation item", () => {
  it("fr_017 is built, titled Commitments, in the same place and with the same path", () => {
    const index = NAVIGATION_CATALOGUE.findIndex((item) => item.itemKey === "my-commitments");
    expect(NAVIGATION_CATALOGUE[index]).toEqual({ groupKey: "my-work", itemKey: "my-commitments", title: "Commitments", path: "/my-commitments", built: true });
    expect(NAVIGATION_CATALOGUE[index - 1].itemKey).toBe("capture-inbox");
  });

  it("fr_017 the commitment pages own the addresses under the item", () => {
    removers.push(registerCommitmentPages());
    expect(subPathOwners().has("my-commitments")).toBe(true);
    const page = featurePageOf("my-commitments")!;
    const id = "5eed0005-0000-4000-8000-000000008001";
    expect(page.render("/my-commitments/new")?.title).toBe("New commitment");
    expect(page.render(`/my-commitments/${id}/edit`)?.title).toBe("Edit commitment");
    expect(page.render("/my-commitments/not-an-id/edit")).toBeNull();
  });

  it("fr_003 the form's addresses are the ones the commitment pages answer", () => {
    expect(commitmentPageOf("/my-commitments/new")).toEqual({ page: "new" });
    expect(commitmentPageOf("/risks/new")).toBeUndefined();
  });
});
