import { initialStack, stackReducer } from '../stack';

type Name = 'main' | 'add' | 'edit';
type Params = unknown;

const start = () => initialStack<Name, Params>('main', undefined);
const names = (s: ReturnType<typeof start>) => s.entries.map((e) => e.name);

describe('navigation stack', () => {
  it('starts with the root route', () => {
    expect(names(start())).toEqual(['main']);
  });

  it('pushes and pops', () => {
    let s = stackReducer(start(), { type: 'push', name: 'add', params: undefined });
    expect(names(s)).toEqual(['main', 'add']);
    s = stackReducer(s, { type: 'pop' });
    expect(names(s)).toEqual(['main']);
  });

  it('never pops the root entry', () => {
    const s = stackReducer(start(), { type: 'pop' });
    expect(names(s)).toEqual(['main']);
  });

  it('replaces the top entry', () => {
    let s = stackReducer(start(), { type: 'push', name: 'add', params: undefined });
    s = stackReducer(s, { type: 'replace', name: 'edit', params: { id: '1' } });
    expect(names(s)).toEqual(['main', 'edit']);
  });

  it('resets to a single entry', () => {
    let s = stackReducer(start(), { type: 'push', name: 'add', params: undefined });
    s = stackReducer(s, { type: 'reset', name: 'main', params: undefined });
    expect(names(s)).toEqual(['main']);
  });

  it('gives every entry a unique key, even for the same route pushed twice', () => {
    let s = stackReducer(start(), { type: 'push', name: 'add', params: undefined });
    s = stackReducer(s, { type: 'push', name: 'add', params: undefined });
    const keys = s.entries.map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
