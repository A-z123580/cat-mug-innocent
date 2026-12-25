// Copies the entry image to /output/entry.png for the judge, falling back
// to ./output/entry.png when /output cannot be created (local runs).
import { copyFileSync, mkdirSync, readFileSync, renameSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
// entry.png is a 1024x1024 JPEG (<=1 MiB): a chubby orange tabby sitting calmly beside a freshly knocked-over coffee mug, coffee spilled across the table, droplets on its raised paw, wide-eyed innocent sideways glance. Reviewed 2026-12-25: composition reads instantly, no garbled text, kept as-is.
const MAX_BYTES = 1024 * 1024; // judge limit: 1 MiB
const sources = [...new Set([join(here, "entry.png"), join(process.cwd(), "entry.png")])];

// The entry is a JPEG stored under a .png name, so check the magic bytes
// (FF D8 FF) instead of trusting the extension, and enforce the size cap
// before copying anything to the output directory.
function isUsableEntry(path: string): boolean {
  try {
    const { size } = statSync(path);
    if (size === 0 || size > MAX_BYTES) return false;
    const head = readFileSync(path).subarray(0, 3);
    return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  } catch {
    return false;
  }
}

const source = sources.find(isUsableEntry);
if (!source) {
  console.error(
    `no usable entry.png (JPEG, 1 byte..1 MiB); looked in: ${sources.join(", ")}`,
  );
  process.exit(1);
}

const sourceBytes = readFileSync(source);
const sourceHash = createHash("sha256").update(sourceBytes).digest("hex");

const destinations = ["/output/entry.png", join(process.cwd(), "output", "entry.png")];
let lastError: unknown;
for (const dest of destinations) {
  try {
    mkdirSync(dirname(dest), { recursive: true });
    // Copy to a temp name in the same directory, verify the bytes, then
    // rename into place so the judge never sees a half-written file.
    const tmp = `${dest}.tmp-${process.pid}`;
    copyFileSync(source, tmp);
    const copiedHash = createHash("sha256").update(readFileSync(tmp)).digest("hex");
    if (copiedHash !== sourceHash) {
      throw new Error(`copied content mismatch for ${dest}`);
    }
    renameSync(tmp, dest);
    console.log(`${dest} (${sourceBytes.length} bytes, sha256 ${sourceHash.slice(0, 12)}…)`);
    lastError = undefined;
    break;
  } catch (err) {
    lastError = err; // try the next destination instead of crashing
  }
}
if (lastError) {
  console.error(`could not copy entry.png anywhere: ${String(lastError)}`);
  process.exit(1);
}
