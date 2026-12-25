import { existsSync, readFileSync, readlinkSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { getRuntimeMetadataPath } from '../../shared/runtime-bootstrap'

// Why: userData is named after the app, so a rename would otherwise open an empty
// profile beside the real one. Append on every rename; never remove.
export const LEGACY_PACKAGED_USER_DATA_DIR_NAMES = ['argus'] as const
export const LEGACY_DEV_USER_DATA_DIR_NAMES = ['argus-dev'] as const

export type LegacyUserDataAdoption = {
  userDataPath: string
  outcome: 'not-needed' | 'adopted' | 'legacy-in-use' | 'rename-failed'
}

function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) {
    return false
  }
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // EPERM means the pid exists but belongs to another user.
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

function readSingletonLockPid(userDataPath: string): number | null {
  try {
    // Chromium's lock is a symlink named `<hostname>-<pid>`.
    const target = readlinkSync(join(userDataPath, 'SingletonLock'))
    return Number(target.slice(target.lastIndexOf('-') + 1))
  } catch {
    return null
  }
}

function readRuntimeMetadataPid(userDataPath: string): number | null {
  try {
    const metadata = JSON.parse(readFileSync(getRuntimeMetadataPath(userDataPath), 'utf8'))
    return typeof metadata?.pid === 'number' ? metadata.pid : null
  } catch {
    return null
  }
}

// Why two signals: dev runs skip the single-instance lock, so only the runtime
// metadata records their pid.
function isHeldByLiveInstance(
  userDataPath: string,
  processAlive: (pid: number) => boolean
): boolean {
  return [readSingletonLockPid(userDataPath), readRuntimeMetadataPid(userDataPath)].some(
    (pid) => pid !== null && processAlive(pid)
  )
}

/**
 * Move a pre-rename profile directory to its current name.
 *
 * When the legacy directory cannot be moved — an older build is still running on it, or
 * the rename fails — the legacy path is returned so the launch keeps using the real
 * profile; the next launch retries.
 */
export function adoptLegacyUserDataDir(
  currentPath: string,
  legacyDirNames: readonly string[],
  processAlive: (pid: number) => boolean = isProcessAlive
): LegacyUserDataAdoption {
  if (!currentPath || existsSync(currentPath)) {
    return { userDataPath: currentPath, outcome: 'not-needed' }
  }
  for (const legacyDirName of legacyDirNames) {
    const legacyPath = join(dirname(currentPath), legacyDirName)
    if (!existsSync(legacyPath)) {
      continue
    }
    if (isHeldByLiveInstance(legacyPath, processAlive)) {
      return { userDataPath: legacyPath, outcome: 'legacy-in-use' }
    }
    try {
      renameSync(legacyPath, currentPath)
      return { userDataPath: currentPath, outcome: 'adopted' }
    } catch {
      return { userDataPath: legacyPath, outcome: 'rename-failed' }
    }
  }
  return { userDataPath: currentPath, outcome: 'not-needed' }
}
