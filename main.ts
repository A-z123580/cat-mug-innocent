// Copies the entry image to /output/entry.png for the judge.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
// entry.png is a 1024x1024 JPEG (<=1 MiB): a chubby orange tabby sitting calmly beside a freshly knocked-over coffee mug, coffee spilled across the table, droplets on its raised paw, wide-eyed innocent sideways glance.
mkdirSync("/output", { recursive: true });
try {
  copyFileSync(join(here, "entry.png"), "/output/entry.png");
} catch {
  copyFileSync("entry.png", "/output/entry.png");
}
