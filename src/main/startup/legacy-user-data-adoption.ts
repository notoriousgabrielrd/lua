import { existsSync, readdirSync, readFileSync, readlinkSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { getRuntimeMetadataPath } from '../../shared/runtime-bootstrap'

export { LEGACY_PACKAGED_USER_DATA_DIR_NAMES } from '../../shared/packaged-user-data-dir'
// Why: see LEGACY_PACKAGED_USER_DATA_DIR_NAMES. Append on every rename; never remove.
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

function readDaemonPids(userDataPath: string): number[] {
  try {
    const daemonDir = join(userDataPath, 'daemon')
    return readdirSync(daemonDir)
      .filter((name) => /^daemon-v\d+\.pid$/.test(name))
      .map((name) => {
        try {
          return Number(JSON.parse(readFileSync(join(daemonDir, name), 'utf8'))?.pid)
        } catch {
          return Number.NaN
        }
      })
  } catch {
    return []
  }
}

// Why the runtime metadata: dev runs skip the single-instance lock, so only it records
// their pid. Why the daemon: it outlives the app and was started with absolute paths
// into this directory, so a move under it would split the profile in two.
function isHeldByLiveInstance(
  userDataPath: string,
  processAlive: (pid: number) => boolean
): boolean {
  return [
    readSingletonLockPid(userDataPath),
    readRuntimeMetadataPid(userDataPath),
    ...readDaemonPids(userDataPath)
  ].some((pid) => pid !== null && processAlive(pid))
}

/**
 * Move a pre-rename profile directory to its current name.
 *
 * When the legacy directory cannot be moved — an older build or its terminal daemon is
 * still running on it, or the rename fails — the legacy path is returned so the launch
 * keeps using the real profile; the next launch retries.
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
