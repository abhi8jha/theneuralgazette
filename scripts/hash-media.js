#!/usr/bin/env node
// Prints the SHA-256 of a media file so it can be pasted into a claim's media entry.
//   npm run media:hash -- src/assets/media/clm-2026-0001/screenshot.png
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
for (const f of process.argv.slice(2)) {
  console.log(createHash("sha256").update(readFileSync(f)).digest("hex") + "  " + f);
}
