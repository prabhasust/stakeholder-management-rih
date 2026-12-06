// Vitest setup file of the offline run only (`vitest.offline.config.ts`): from here, no test can leave this computer.
import { blockOutboundNetwork } from "./block-outbound-network";

blockOutboundNetwork();
