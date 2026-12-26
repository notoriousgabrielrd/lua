import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resolveDevUserDataDir } from './legacy-dev-user-data-dir.mjs'

describe('resolveDevUserDataDir', () => {
  let appData
  let current
  let legacy

  beforeEach(() => {
    appData = mkdtempSync(path.join(tmpdir(), 'legacy-dev-user-data-'))
    current = path.join(appData, 'lua-dev')
    legacy = path.join(appData, 'argus-dev')
  })

  afterEach(() => {
    rmSync(appData, { recursive: true, force: true })
  })

  it('stays on the pre-rename dev profile without moving it', () => {
    mkdirSync(legacy)
    writeFileSync(path.join(legacy, 'orca-data.json'), '{}')

    expect(resolveDevUserDataDir(current)).toBe(legacy)
    expect(existsSync(path.join(legacy, 'orca-data.json'))).toBe(true)
    expect(existsSync(current)).toBe(false)
  })

  it('ignores an empty current-name directory left beside the real profile', () => {
    mkdirSync(legacy)
    mkdirSync(current)

    expect(resolveDevUserDataDir(current)).toBe(legacy)
  })

  it('uses the current name when there was never another', () => {
    expect(resolveDevUserDataDir(current)).toBe(current)
  })
})
