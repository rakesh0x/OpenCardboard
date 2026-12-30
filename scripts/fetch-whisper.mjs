#!/usr/bin/env node
/**
 * Put a whisper.cpp CLI into apps/desktop/bin/<plat>-<arch>/ for bundling.
 * whisper.cpp publishes no macOS CLI, so macOS builds it from source.
 * Dev machines can simply `brew install whisper-cpp` — the app falls back to PATH.
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

if (process.platform !== 'darwin') {
  console.error(
    `No whisper-cli recipe for ${process.platform}. Build it from source into apps/desktop/bin/${process.platform}-${process.arch}/.`,
  );
  process.exit(1);
}
const script = join(dirname(fileURLToPath(import.meta.url)), 'build-mac-tools.sh');
execFileSync(script, ['whisper'], { stdio: 'inherit' });
