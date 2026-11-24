import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';

export interface PrivateStorage {
  put(content: Uint8Array): Promise<string>;
  read(key: string): Promise<Uint8Array>;
}

export function localPrivateStorage(root: string): PrivateStorage {
  if (!isAbsolute(root)) throw new Error('Private storage requires an absolute directory outside the web root.');
  return {
    async put(content) {
      await mkdir(root, { recursive: true, mode: 0o700 });
      const key = randomUUID();
      await writeFile(join(root, key), content, { flag: 'wx', mode: 0o600 });
      return key;
    },
    async read(key) {
      if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(key)) {
        throw new Error('Invalid private storage key.');
      }
      return readFile(join(root, key));
    },
  };
}
