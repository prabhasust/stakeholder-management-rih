// F-009 (T031, port §1): CON-01 for the directory pick-up of a backend started on a developer workstation. It lives in
// scripts/, not services/, because the backend never imports the identity connector (F-004 rule): the start builds it
// and hands in the two reads the pick-up uses.
import { createDirectoryConnector } from "../connectors/entra-directory/directory-connector";
import type { SecretStore } from "../connectors/shared/secret-store";
import type { EnvironmentProfile } from "../services/bff/src/config/environment-profile";
import type { PickupDirectory } from "../services/bff/src/directory-access/directory-pickup";
import type { SyncDirectory } from "../services/bff/src/directory-access/internal-people-sync";

/**
 * CON-01 in simulated mode, pointed at the identity mock the profile names. The pick-up's own time limit and retry
 * limit replace the connector's (data-model §7). `supportGroupId` is F-008's support group: CON-01 refuses to read it
 * (Q7), whatever the pick-up settings list.
 */
export function createPickupDirectory(
  profile: EnvironmentProfile,
  secrets: SecretStore,
  trustedCertificate: Buffer,
  supportGroupId?: string,
): PickupDirectory {
  const connector = connectorOf(profile, secrets, trustedCertificate, supportGroupId);
  return {
    listGroupMemberAccounts: (groupId, context) => connector.listGroupMemberAccounts(groupId, context),
    getUserAccount: (userId, context) => connector.getUserAccount(userId, context),
  };
}

/**
 * F-014 (IPS-02): the one CON-01 read of the internal-people sync, the users with their work phone and unit. The same
 * connector settings as the pick-up, as the service, read-only; no new permission (`Directory.Read.All`, approved).
 */
export function createSyncDirectory(
  profile: EnvironmentProfile,
  secrets: SecretStore,
  trustedCertificate: Buffer,
  supportGroupId?: string,
): SyncDirectory {
  const connector = connectorOf(profile, secrets, trustedCertificate, supportGroupId);
  return {
    listUsers: async (context) => {
      const users = await connector.listUsers(context, { workContact: true });
      if (users.status === "failure") return users;
      // Only the fields the sync maps leave this file: not the display name or the account name.
      return {
        ...users,
        value: users.value.map((user) => ({
          objectId: user.objectId, givenName: user.givenName, surname: user.surname, mail: user.mail, jobTitle: user.jobTitle,
          workPhone: user.workPhone, unit: user.unit,
        })),
      };
    },
  };
}

function connectorOf(profile: EnvironmentProfile, secrets: SecretStore, trustedCertificate: Buffer, supportGroupId?: string) {
  const pickup = profile.directoryPickup;
  return createDirectoryConnector({
    environment: "simulation",
    mode: "simulated",
    settings: {
      ...profile.directoryConnector,
      callTimeLimitSeconds: pickup?.callTimeLimitSeconds ?? profile.directoryConnector.callTimeLimitSeconds,
      retryLimit: pickup?.retryLimit ?? profile.directoryConnector.retryLimit,
      refusedGroupIds: supportGroupId === undefined ? [] : [supportGroupId],
    },
    secrets,
    trustedCertificate,
    // Diagnostics hold categories and counts only; the start writes them to standard error like its other lines.
    onDiagnostic: (diagnostic) => { process.stderr.write(`con-01: ${JSON.stringify(diagnostic)}\n`); },
  });
}
