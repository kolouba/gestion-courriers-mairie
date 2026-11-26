import { del, get, put } from '@vercel/blob';

let testAdapter = null;

export function setBlobAdapterForTests(adapter) {
  testAdapter = adapter;
}

export async function putBlob(name, body, options) {
  if (testAdapter?.put) return testAdapter.put(name, body, options);
  return put(name, body, options);
}

export async function getBlob(url) {
  if (testAdapter?.get) return testAdapter.get(url);
  const result = await get(url, { access: 'private', useCache: false });
  if (!result) return null;
  return {
    buffer: Buffer.from(await new Response(result.stream).arrayBuffer()),
    contentType: result.blob.contentType,
    size: result.blob.size
  };
}

export async function deleteBlob(url) {
  if (testAdapter?.delete) return testAdapter.delete(url);
  return del(url);
}
