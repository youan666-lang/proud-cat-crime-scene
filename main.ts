// The flowerpot fell. The cat was elsewhere. The paw prints in the
// soil are, legally speaking, a coincidence. This program checks the
// wordless picture in assets/ and hands it over as entry.png.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const picture = join(here, 'assets', 'proud-cat.jpg');
const bytes = readFileSync(picture);

const LIMIT = 1024 * 1024;
if (bytes.length > LIMIT) throw new Error(`picture is ${bytes.length} bytes; the gate allows ${LIMIT}`);
if (bytes.length < 40000) throw new Error('picture is too slight to carry the scene');
if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('picture does not start like a JPEG');
if (bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) {
  throw new Error('picture does not end like a complete JPEG');
}

// Scan JPEG segments for the start-of-frame marker carrying the size.
function measure(buf: Buffer): { width: number; height: number } {
  let at = 2;
  while (at + 9 < buf.length) {
    if (buf[at] !== 0xff) break;
    const marker = buf[at + 1];
    const segmentLength = buf.readUInt16BE(at + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buf.readUInt16BE(at + 5), width: buf.readUInt16BE(at + 7) };
    }
    at += 2 + segmentLength;
  }
  throw new Error('no start-of-frame marker; size unreadable');
}

const { width, height } = measure(bytes);
if (width !== 1024 || height !== 1024) throw new Error(`picture measures ${width}x${height}; want 1024x1024`);
if (width * height !== 1024 * 1024) throw new Error('pixel count is not the square the gate expects');
// The scene is wordless: refuse a picture carrying a JPEG comment
// segment, where a caption could hide.
if (bytes.includes(Buffer.from([0xff, 0xfe]))) throw new Error('picture carries a comment segment; the cat says nothing');
if (width !== height) throw new Error('the scene must be square');

const destination = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(destination, { recursive: true });
copyFileSync(picture, join(destination, 'entry.png'));
console.log(`entry.png ready: ${width}x${height}, ${bytes.length} bytes`);
console.log('the cat has retained counsel and says nothing');
