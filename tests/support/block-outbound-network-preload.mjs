// Loaded with `node --import` into a process a test starts, so that process can reach nothing but this computer
// (F-013 T009, LS-06, SIM-TEN-08). It uses the same blocker the offline run uses. Node 24 strips the types of the
// imported TypeScript file itself, so this preload needs no loader of its own.
import { blockOutboundNetwork } from "./block-outbound-network.ts";

blockOutboundNetwork();
