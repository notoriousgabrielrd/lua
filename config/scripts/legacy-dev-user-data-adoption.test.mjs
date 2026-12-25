import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { adoptLegacyDevUserDataDir } from './legacy-dev-user-data-adoption.mjs'

const LIVE_PID = 4242
const isLivePid = (pid) => pid === LIVE_PID

describe('adoptLegacyDevUserDataDir', () => {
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

  it('moves the pre-rename dev profile before the launcher creates the new one', () => {
    mkdirSync(legacy)
    writeFileSync(path.join(legacy, 'orca-data.json'), '{}')

    expect(adoptLegacyDevUserDataDir(current, isLivePid)).toBe(current)
    expect(existsSync(legacy)).toBe(false)
    expect(existsSync(path.join(current, 'orca-data.json'))).toBe(true)
  })

  it('keeps using the legacy profile while an older dev run is alive on it', () => {
    mkdirSync(legacy)
    writeFileSync(path.join(legacy, 'orca-runtime.json'), JSON.stringify({ pid: LIVE_PID }))

    expect(adoptLegacyDevUserDataDir(current, isLivePid)).toBe(legacy)
    expect(existsSync(current)).toBe(false)
  })

  it('keeps using the legacy profile while its terminal daemon is still alive', () => {
    mkdirSync(path.join(legacy, 'daemon'), { recursive: true })
    writeFileSync(path.join(legacy, 'daemon', 'daemon-v33.pid'), JSON.stringify({ pid: LIVE_PID }))

    expect(adoptLegacyDevUserDataDir(current, isLivePid)).toBe(legacy)
    expect(existsSync(current)).toBe(false)
  })

  it('leaves both directories alone once the current profile exists', () => {
    mkdirSync(legacy)
    mkdirSync(current)

    expect(adoptLegacyDevUserDataDir(current, isLivePid)).toBe(current)
    expect(existsSync(legacy)).toBe(true)
  })
})
