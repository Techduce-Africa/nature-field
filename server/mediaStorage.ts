import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

export interface MediaStorage {
  readonly driver: 'local' | 's3';
  put(content: Uint8Array, contentType: string): Promise<string>;
  read(key: string): Promise<Uint8Array>;
  remove(key: string): Promise<void>;
}

const keyPattern = /^media\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

function checkedKey(key: string) {
  if (!keyPattern.test(key)) throw new Error('Invalid media storage key.');
  return key;
}

export function localMediaStorage(root: string): MediaStorage {
  if (!path.isAbsolute(root)) throw new Error('Media storage requires an absolute directory.');
  const file = (key: string) => path.join(root, ...checkedKey(key).split('/'));
  return {
    driver: 'local',
    async put(content) {
      const key = `media/${randomUUID()}`;
      await mkdir(path.dirname(file(key)), { recursive: true, mode: 0o700 });
      await writeFile(file(key), content, { flag: 'wx', mode: 0o600 });
      return key;
    },
    async read(key) { return readFile(file(key)); },
    async remove(key) { await rm(file(key), { force: true }); },
  };
}

export function s3MediaStorage(options: { bucket: string; region: string; endpoint?: string; accessKeyId: string; secretAccessKey: string }): MediaStorage {
  const client = new S3Client({
    region: options.region, endpoint: options.endpoint, forcePathStyle: Boolean(options.endpoint),
    credentials: { accessKeyId: options.accessKeyId, secretAccessKey: options.secretAccessKey },
  });
  return {
    driver: 's3',
    async put(content, contentType) {
      const key = `media/${randomUUID()}`;
      await client.send(new PutObjectCommand({ Bucket: options.bucket, Key: key, Body: content, ContentType: contentType }));
      return key;
    },
    async read(key) {
      const result = await client.send(new GetObjectCommand({ Bucket: options.bucket, Key: checkedKey(key) }));
      if (!result.Body) throw new Error('Stored media object is empty.');
      return result.Body.transformToByteArray();
    },
    async remove(key) {
      await client.send(new DeleteObjectCommand({ Bucket: options.bucket, Key: checkedKey(key) }));
    },
  };
}

/** Returns null when no durable storage is configured for a hosted environment. */
export function mediaStorageFromEnv(env = process.env): MediaStorage | null {
  if (env.NF_STORAGE_DRIVER === 's3') {
    const { NF_S3_BUCKET: bucket, NF_S3_REGION: region = 'auto', NF_S3_ENDPOINT: endpoint,
      NF_S3_ACCESS_KEY_ID: accessKeyId, NF_S3_SECRET_ACCESS_KEY: secretAccessKey } = env;
    if (!bucket || !accessKeyId || !secretAccessKey) {
      throw new Error('Set NF_S3_BUCKET, NF_S3_ACCESS_KEY_ID and NF_S3_SECRET_ACCESS_KEY for S3 media storage.');
    }
    return s3MediaStorage({ bucket, region, endpoint: endpoint || undefined, accessKeyId, secretAccessKey });
  }
  if (env.NF_STORAGE_DRIVER === 'local' || env.NODE_ENV !== 'production') {
    return localMediaStorage(path.resolve(env.NF_MEDIA_DIR || '.data/media'));
  }
  return null;
}

export type MediaKind = 'image' | 'video' | 'audio' | 'document' | 'spreadsheet' | 'presentation';

interface FileRule { mime: string; kind: MediaKind; signature: (bytes: Uint8Array) => boolean }

const startsWith = (bytes: Uint8Array, ...values: number[]) => values.every((value, index) => bytes[index] === value);
const ascii = (bytes: Uint8Array, start: number, text: string) =>
  [...text].every((char, index) => bytes[start + index] === char.charCodeAt(0));
const zip = (bytes: Uint8Array) => startsWith(bytes, 0x50, 0x4b, 0x03, 0x04);
const ole = (bytes: Uint8Array) => startsWith(bytes, 0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1);
const isoMedia = (bytes: Uint8Array) => ascii(bytes, 4, 'ftyp');

function plainText(bytes: Uint8Array) {
  if (bytes.includes(0)) return false;
  try { new TextDecoder('utf-8', { fatal: true }).decode(bytes); return true; } catch { return false; }
}

export const fileRules: Record<string, FileRule> = {
  jpg: { mime: 'image/jpeg', kind: 'image', signature: b => startsWith(b, 0xff, 0xd8, 0xff) },
  jpeg: { mime: 'image/jpeg', kind: 'image', signature: b => startsWith(b, 0xff, 0xd8, 0xff) },
  png: { mime: 'image/png', kind: 'image', signature: b => startsWith(b, 0x89, 0x50, 0x4e, 0x47) },
  gif: { mime: 'image/gif', kind: 'image', signature: b => ascii(b, 0, 'GIF8') },
  webp: { mime: 'image/webp', kind: 'image', signature: b => ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP') },
  avif: { mime: 'image/avif', kind: 'image', signature: isoMedia },
  mp4: { mime: 'video/mp4', kind: 'video', signature: isoMedia },
  mov: { mime: 'video/quicktime', kind: 'video', signature: isoMedia },
  webm: { mime: 'video/webm', kind: 'video', signature: b => startsWith(b, 0x1a, 0x45, 0xdf, 0xa3) },
  mp3: { mime: 'audio/mpeg', kind: 'audio', signature: b => ascii(b, 0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) },
  m4a: { mime: 'audio/mp4', kind: 'audio', signature: isoMedia },
  wav: { mime: 'audio/wav', kind: 'audio', signature: b => ascii(b, 0, 'RIFF') && ascii(b, 8, 'WAVE') },
  ogg: { mime: 'audio/ogg', kind: 'audio', signature: b => ascii(b, 0, 'OggS') },
  pdf: { mime: 'application/pdf', kind: 'document', signature: b => ascii(b, 0, '%PDF-') },
  doc: { mime: 'application/msword', kind: 'document', signature: ole },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', kind: 'document', signature: zip },
  txt: { mime: 'text/plain; charset=utf-8', kind: 'document', signature: plainText },
  xls: { mime: 'application/vnd.ms-excel', kind: 'spreadsheet', signature: ole },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', kind: 'spreadsheet', signature: zip },
  csv: { mime: 'text/csv; charset=utf-8', kind: 'spreadsheet', signature: plainText },
  ppt: { mime: 'application/vnd.ms-powerpoint', kind: 'presentation', signature: ole },
  pptx: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', kind: 'presentation', signature: zip },
};

export const sizeLimits: Record<MediaKind, number> = {
  image: 15 * 1024 * 1024, video: 100 * 1024 * 1024, audio: 30 * 1024 * 1024,
  document: 25 * 1024 * 1024, spreadsheet: 25 * 1024 * 1024, presentation: 50 * 1024 * 1024,
};
export const maxUploadBytes = sizeLimits.video;

export type FileCheck = { ok: true; rule: FileRule } | { ok: false; message: string };

export function inspectFile(fileName: string, bytes: Uint8Array): FileCheck {
  const extension = fileName.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '';
  const rule = fileRules[extension];
  if (!rule) return { ok: false, message: `.${extension || 'unknown'} files are not accepted. Upload images, video, audio, PDF, Word, Excel, CSV, text or PowerPoint files.` };
  if (!bytes.length) return { ok: false, message: 'The file is empty.' };
  if (bytes.length > sizeLimits[rule.kind]) {
    return { ok: false, message: `${rule.kind[0].toUpperCase()}${rule.kind.slice(1)} files must be ${sizeLimits[rule.kind] / 1024 / 1024} MB or smaller.` };
  }
  if (!rule.signature(bytes)) return { ok: false, message: `The file content does not match the .${extension} format.` };
  return { ok: true, rule };
}
