// Which library screen an address shows. The one on-demand entry to the library screens (F-010's first-load budget).
import type { LibraryAddress } from "./library-paths";
import { LibraryPage } from "./LibraryPage";
import { PositionPage } from "./PositionPage";

/** The `key` starts a screen afresh when the address moves to another position. */
export default function LibraryScreens({ address }: { address: LibraryAddress }) {
  return address.page === "position" ? <PositionPage key={address.id} id={address.id} /> : <LibraryPage />;
}
