import { readPuzzle, type PuzzleData } from './puzzle';

const maxEncoded = 16000;
const maxBytes = 65536;

export async function puzzleLink(data: PuzzleData, base: string) {
  const blob = new Blob([JSON.stringify(data)]);
  if (blob.size > maxBytes) throw new Error('This puzzle is too large to share.');
  const stream = blob.stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const code = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  if (code.length > maxEncoded) throw new Error('This puzzle is too large to share.');
  const url = new URL(base);
  url.search = '';
  url.hash = 'puzzle=' + code;
  return url.href;
}

export async function openPuzzleLink(hash: string) {
  const code = hash.slice('#puzzle='.length);
  if (!hash.startsWith('#puzzle=') || code.length > maxEncoded || !/^[\w-]+$/.test(code)) throw new Error('Invalid puzzle link.');
  const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  // Enforce the decoded size while streaming, before buffering arbitrary link data.
  const buffer = new Uint8Array(maxBytes);
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (length + value.length > maxBytes) {
      await reader.cancel();
      throw new Error('Puzzle too large.');
    }
    buffer.set(value, length);
    length += value.length;
  }
  const json = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length));
  // The fragment identifies this particular puzzle's local build, even
  // when two creators use the same title or the same starting board.
  return { ...readPuzzle(JSON.parse(json)), slug: code };
}
