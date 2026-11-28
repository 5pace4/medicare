/**
 * Pure navigation stack logic (no React, no native). Generic over the route map so adding a
 * screen is: add an entry to `RouteParams` (routes.ts) and register it in `screens.tsx`.
 */

export interface StackEntry<Name extends string = string, Params = unknown> {
  /** Unique per entry so the same route can be on the stack twice. */
  key: number;
  name: Name;
  params: Params;
}

export interface StackState<Name extends string = string, Params = unknown> {
  entries: StackEntry<Name, Params>[];
  nextKey: number;
}

export type StackAction<Name extends string, Params> =
  | { type: 'push'; name: Name; params: Params }
  | { type: 'replace'; name: Name; params: Params }
  | { type: 'pop' }
  | { type: 'reset'; name: Name; params: Params };

export function initialStack<Name extends string, Params>(
  name: Name,
  params: Params,
): StackState<Name, Params> {
  return { entries: [{ key: 0, name, params }], nextKey: 1 };
}

export function stackReducer<Name extends string, Params>(
  state: StackState<Name, Params>,
  action: StackAction<Name, Params>,
): StackState<Name, Params> {
  switch (action.type) {
    case 'push':
      return {
        entries: [
          ...state.entries,
          { key: state.nextKey, name: action.name, params: action.params },
        ],
        nextKey: state.nextKey + 1,
      };
    case 'replace':
      return {
        entries: [
          ...state.entries.slice(0, -1),
          { key: state.nextKey, name: action.name, params: action.params },
        ],
        nextKey: state.nextKey + 1,
      };
    case 'pop':
      // The root entry is never popped; the OS back button handles leaving the app.
      return state.entries.length > 1 ? { ...state, entries: state.entries.slice(0, -1) } : state;
    case 'reset':
      return {
        entries: [{ key: state.nextKey, name: action.name, params: action.params }],
        nextKey: state.nextKey + 1,
      };
  }
}
