import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import { BackHandler } from 'react-native';

import type { RouteName, RouteParams } from './routes';
import { initialStack, stackReducer, type StackEntry, type StackState } from './stack';

type AnyParams = RouteParams[RouteName];
type State = StackState<RouteName, AnyParams>;

export interface Navigation {
  navigate<K extends RouteName>(
    name: K,
    ...args: RouteParams[K] extends undefined ? [] : [params: RouteParams[K]]
  ): void;
  replace<K extends RouteName>(
    name: K,
    ...args: RouteParams[K] extends undefined ? [] : [params: RouteParams[K]]
  ): void;
  goBack(): void;
  canGoBack: boolean;
}

interface Context {
  nav: Navigation;
  entries: StackEntry<RouteName, AnyParams>[];
}

const NavContext = createContext<Context | null>(null);

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(
    (s: State, a: Parameters<typeof stackReducer<RouteName, AnyParams>>[1]) => stackReducer(s, a),
    undefined,
    (): State => initialStack<RouteName, AnyParams>('main', undefined),
  );

  const canGoBack = state.entries.length > 1;

  const goBack = useCallback(() => dispatch({ type: 'pop' }), []);

  // Android back: pop a pushed screen. At the root, return false so the OS closes the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack) return false;
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [canGoBack, goBack]);

  const value = useMemo<Context>(
    () => ({
      entries: state.entries,
      nav: {
        navigate: (name, ...args) => dispatch({ type: 'push', name, params: args[0] as AnyParams }),
        replace: (name, ...args) =>
          dispatch({ type: 'replace', name, params: args[0] as AnyParams }),
        goBack,
        canGoBack,
      },
    }),
    [state.entries, goBack, canGoBack],
  );

  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

function useContextValue(): Context {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error('useNavigation must be used inside <NavigationProvider>');
  return ctx;
}

export function useNavigation(): Navigation {
  return useContextValue().nav;
}

export function useStackEntries() {
  return useContextValue().entries;
}
