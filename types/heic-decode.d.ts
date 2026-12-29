/**
 * heic-decode (ISC, met libheif-js) heeft geen eigen typen. Alleen wat lib/profile/foto-omzetten.ts gebruikt:
 * één HEIC/HEIF-foto naar RGBA-pixels.
 */
declare module "heic-decode" {
  interface HeicBeeld {
    width: number;
    height: number;
    data: Uint8ClampedArray;
  }
  function decode(opts: { buffer: Buffer | ArrayBuffer | Uint8Array }): Promise<HeicBeeld>;
  export default decode;
}
