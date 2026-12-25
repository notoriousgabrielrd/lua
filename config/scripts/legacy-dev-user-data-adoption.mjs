import { existsSync, readdirSync, readFileSync, renameSync } from 'node:fs'
import path from 'node:path'

// Keep in sync with src/main/startup/legacy-user-data-adoption.ts.
const LEGACY_DEV_USER_DATA_DIR_NAMES = ['argus-dev']

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) {
    return false
  }
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM'
  }
}

function readRuntimePid(userDataPath) {
  try {
    return JSON.parse(readFileSync(path.join(userDataPath, 'orca-runtime.json'), 'utf8')).pid
  } catch {
    return null
  }
}

function readDaemonPids(userDataPath) {
  try {
    const daemonDir = path.join(userDataPath, 'daemon')
    return readdirSync(daemonDir)
      .filter((name) => /^daemon-v\d+\.pid$/.test(name))
      .map((name) => {
        try {
          return JSON.parse(readFileSync(path.join(daemonDir, name), 'utf8')).pid
        } catch {
          return null
        }
      })
  } catch {
    return []
  }
}

// Why here as well as in the main process: the dev launcher creates the profile directory
// before Electron starts, which would hide a pre-rename profile from the main-process move.
export function adoptLegacyDevUserDataDir(currentPath, processAlive = isProcessAlive) {
  if (existsSync(currentPath)) {
    return currentPath
  }
  for (const legacyDirName of LEGACY_DEV_USER_DATA_DIR_NAMES) {
    const legacyPath = path.join(path.dirname(currentPath), legacyDirName)
    if (!existsSync(legacyPath)) {
      continue
    }
    // Why the daemon: it outlives the app and holds absolute paths into this directory.
    if ([readRuntimePid(legacyPath), ...readDaemonPids(legacyPath)].some(processAlive)) {
      return legacyPath
    }
    try {
      renameSync(legacyPath, currentPath)
      return currentPath
    } catch {
      return legacyPath
    }
  }
  return currentPath
}
