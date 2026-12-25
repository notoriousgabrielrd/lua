import { existsSync, readFileSync, renameSync } from 'node:fs'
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
    if (processAlive(readRuntimePid(legacyPath))) {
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
