import { del, put } from '@vercel/blob';

let testAdapter = null;

export function setBlobAdapterForTests(adapter) {
  testAdapter = adapter;
}

export async function putBlob(name, body, options) {
  if (testAdapter?.put) return testAdapter.put(name, body, options);
  return put(name, body, options);
}

export async function deleteBlob(url) {
  if (testAdapter?.delete) return testAdapter.delete(url);
  return del(url);
}
