import { existsSync } from 'node:fs'
import { join } from 'node:path'

export const PACKAGED_USER_DATA_DIR_NAME = 'lua'

// Why: userData is named after the app, so every rename leaves a profile under the old
// name until the app moves it. Append on every rename; never remove.
export const LEGACY_PACKAGED_USER_DATA_DIR_NAMES = ['argus'] as const

/** The packaged profile as a process outside the app must see it: a pre-rename profile
 *  the app has not moved yet (an older build or its terminal daemon still holds it)
 *  is the live one. */
export function resolvePackagedUserDataDir(
  baseDir: string,
  exists: (path: string) => boolean = existsSync
): string {
  const current = join(baseDir, PACKAGED_USER_DATA_DIR_NAME)
  if (exists(current)) {
    return current
  }
  const legacy = LEGACY_PACKAGED_USER_DATA_DIR_NAMES.map((name) => join(baseDir, name)).find(
    (candidate) => exists(candidate)
  )
  return legacy ?? current
}
