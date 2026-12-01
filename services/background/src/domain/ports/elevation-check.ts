// Port: is an elevation approved for this caller (NFR-SEC-A05, D-Q5). F-008 supplies the real check (CON-14).
import type { VerifiedCaller } from "./caller-verifier";

export interface ElevationCheck {
  isApproved(elevationRef: string, caller: VerifiedCaller): Promise<boolean>;
}
