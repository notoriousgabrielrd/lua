import { existsSync } from 'node:fs'
import { join } from 'node:path'

export const PACKAGED_USER_DATA_DIR_NAME = 'lua'
export const DEV_USER_DATA_DIR_NAME = 'lua-dev'

// Why: userData is named after the app, and a rename never moves it — a profile stores
// absolute paths into itself (managed Claude/Codex homes, Codex session state), so a move
// strands saved logins. Oldest first; append on every rename, never remove.
export const LEGACY_PACKAGED_USER_DATA_DIR_NAMES = ['argus'] as const
export const LEGACY_DEV_USER_DATA_DIR_NAMES = ['argus-dev'] as const

/** The profile an install created under an earlier app name, which is where it still lives.
 *  Why it wins even beside a current-name directory: nothing moves a profile, so the two
 *  only coexist when a launch made an empty one next to the real data. */
export function findLegacyUserDataDir(
  baseDir: string,
  legacyDirNames: readonly string[],
  exists: (path: string) => boolean = existsSync
): string | null {
  return legacyDirNames.map((name) => join(baseDir, name)).find(exists) ?? null
}

/** The packaged profile as a process outside the app must see it. */
export function resolvePackagedUserDataDir(
  baseDir: string,
  exists: (path: string) => boolean = existsSync
): string {
  return (
    findLegacyUserDataDir(baseDir, LEGACY_PACKAGED_USER_DATA_DIR_NAMES, exists) ??
    join(baseDir, PACKAGED_USER_DATA_DIR_NAME)
  )
}
