import { getRandomBytes } from 'expo-crypto';

import { uuidv7 } from '@/domain/id';

export function newId(): string {
  return uuidv7(Date.now(), getRandomBytes);
}
