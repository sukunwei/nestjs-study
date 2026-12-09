import { Role } from '../stores/session.js';

/** The actions the console can offer. */
export const Action = {
  Read: 'read',
  Create: 'create',
  Update: 'update',
  Delete: 'delete',
} as const;

export type ActionName = (typeof Action)[keyof typeof Action];

/**
 * The smallest role number that may do an action.
 *
 * The backend's guard compares it the same way: the person's role has to be
 * at most this number.
 */
const REQUIRED_ROLE: Record<ActionName, number> = {
  [Action.Read]: Role.ReadOnly,
  [Action.Create]: Role.Developer,
  [Action.Update]: Role.Developer,
  [Action.Delete]: Role.Admin,
};

/**
 * Whether the console offers an action to a person with this role.
 *
 * Reading is always offered to a person who is signed in: a role the console
 * does not know must not lock them out of looking, and the API is the one
 * that refuses what the role does not allow.
 */
export function can(role: number | null | undefined, action: ActionName): boolean {
  if (typeof role !== 'number') return false;
  if (action === Action.Read) return true;
  return role <= REQUIRED_ROLE[action];
}
