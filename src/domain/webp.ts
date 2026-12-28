/** Format: https://developers.google.com/speed/webp/docs/riff_container */
const FIRST_CHUNK = 12;
const CHUNK_NAME_SIZE = 4;
const CHUNK_HEADER_SIZE = 8;

/** True when the image of a WebP file is stored without loss. False for animations. */
export function isLosslessWebp(bytes: Uint8Array): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let start = FIRST_CHUNK;
  while (start + CHUNK_HEADER_SIZE <= bytes.length) {
    const name = String.fromCharCode(...bytes.subarray(start, start + CHUNK_NAME_SIZE));
    if (name === "VP8L") return true;
    if (name === "VP8 ") return false;
    const size = view.getUint32(start + CHUNK_NAME_SIZE, true);
    // Chunks start at even positions
    start += CHUNK_HEADER_SIZE + size + (size % 2);
  }
  return false;
}
