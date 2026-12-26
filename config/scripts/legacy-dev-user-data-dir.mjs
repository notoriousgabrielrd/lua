import { existsSync } from 'node:fs'
import path from 'node:path'

// Keep in sync with src/shared/user-data-dir.ts.
const LEGACY_DEV_USER_DATA_DIR_NAMES = ['argus-dev']

// Why here as well as in the main process: the dev launcher creates the profile directory
// before Electron starts. Why the pre-rename one wins and is never moved: a profile stores
// absolute paths into itself, so it stays where it was created.
export function resolveDevUserDataDir(currentPath, exists = existsSync) {
  const legacyPath = LEGACY_DEV_USER_DATA_DIR_NAMES.map((name) =>
    path.join(path.dirname(currentPath), name)
  ).find(exists)
  return legacyPath ?? currentPath
}
