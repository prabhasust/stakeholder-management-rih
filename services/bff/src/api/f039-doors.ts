// F-039 T001 (contracts/f039-bff.openapi.yaml): the five doors of the Dynamics 365 and Power Apps connectors.
//   GET /api/v1/dynamics/accounts                 listDynamicsAccounts
//   GET /api/v1/dynamics/accounts/{accountId}     readDynamicsAccount
//   GET /api/v1/dynamics/contacts                 listDynamicsContacts
//   GET /api/v1/dynamics/contacts/{contactId}     readDynamicsContact
//   GET /api/v1/app-actions/{actionId}            callAppAction
// Until the door tasks (T036 for the four Dynamics doors, T048 for the app action) build them, each answers 501 with no
// body, so the served-contract guard and the door inventory can name the contract. The route table lives here so the
// later tasks replace the answer and leave the paths alone.

export type F039Operation = "listDynamicsAccounts" | "readDynamicsAccount" | "listDynamicsContacts" | "readDynamicsContact" | "callAppAction";

export interface F039Route {
  operation: F039Operation;
}

const ACCOUNTS_PATH = "/api/v1/dynamics/accounts";
const CONTACTS_PATH = "/api/v1/dynamics/contacts";
const ACCOUNT_ONE_PATH = /^\/api\/v1\/dynamics\/accounts\/[^/]+$/;
const CONTACT_ONE_PATH = /^\/api\/v1\/dynamics\/contacts\/[^/]+$/;
const APP_ACTION_PATH = /^\/api\/v1\/app-actions\/[^/]+$/;

/** The F-039 operation a request is for, or undefined (any other method or path is not claimed: the router's 404). */
export function f039RouteOf(method: string | undefined, path: string): F039Route | undefined {
  if (method !== "GET") return undefined;
  if (path === ACCOUNTS_PATH) return { operation: "listDynamicsAccounts" };
  if (path === CONTACTS_PATH) return { operation: "listDynamicsContacts" };
  if (ACCOUNT_ONE_PATH.test(path)) return { operation: "readDynamicsAccount" };
  if (CONTACT_ONE_PATH.test(path)) return { operation: "readDynamicsContact" };
  if (APP_ACTION_PATH.test(path)) return { operation: "callAppAction" };
  return undefined;
}
