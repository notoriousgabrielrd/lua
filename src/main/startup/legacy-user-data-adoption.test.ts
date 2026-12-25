import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { adoptLegacyUserDataDir } from './legacy-user-data-adoption'

const LIVE_PID = 4242
const isLivePid = (pid: number): boolean => pid === LIVE_PID

describe('adoptLegacyUserDataDir', () => {
  let appData: string
  let current: string
  let legacy: string

  beforeEach(() => {
    appData = mkdtempSync(join(tmpdir(), 'legacy-user-data-'))
    current = join(appData, 'lua')
    legacy = join(appData, 'argus')
  })

  afterEach(() => {
    rmSync(appData, { recursive: true, force: true })
  })

  it('moves the pre-rename profile to the current name', () => {
    mkdirSync(legacy)
    writeFileSync(join(legacy, 'orca-data.json'), '{"kept":true}')

    expect(adoptLegacyUserDataDir(current, ['argus'], isLivePid)).toEqual({
      userDataPath: current,
      outcome: 'adopted'
    })
    expect(existsSync(legacy)).toBe(false)
    expect(readFileSync(join(current, 'orca-data.json'), 'utf8')).toBe('{"kept":true}')
  })

  it('never touches the legacy profile once the current one exists', () => {
    mkdirSync(legacy)
    mkdirSync(current)

    expect(adoptLegacyUserDataDir(current, ['argus'], isLivePid).outcome).toBe('not-needed')
    expect(existsSync(legacy)).toBe(true)
  })

  it('is a no-op on a fresh install', () => {
    expect(adoptLegacyUserDataDir(current, ['argus'], isLivePid)).toEqual({
      userDataPath: current,
      outcome: 'not-needed'
    })
    expect(existsSync(current)).toBe(false)
  })

  it.skipIf(process.platform === 'win32')(
    'stays on the legacy profile while an older build holds its single-instance lock',
    () => {
      mkdirSync(legacy)
      symlinkSync(`some-host.local-${LIVE_PID}`, join(legacy, 'SingletonLock'))

      expect(adoptLegacyUserDataDir(current, ['argus'], isLivePid)).toEqual({
        userDataPath: legacy,
        outcome: 'legacy-in-use'
      })
      expect(existsSync(current)).toBe(false)
    }
  )

  it('stays on the legacy profile while a lock-less dev run records a live runtime pid', () => {
    mkdirSync(legacy)
    writeFileSync(join(legacy, 'orca-runtime.json'), JSON.stringify({ pid: LIVE_PID }))

    expect(adoptLegacyUserDataDir(current, ['argus'], isLivePid).outcome).toBe('legacy-in-use')
    expect(existsSync(legacy)).toBe(true)
  })

  it('stays on the legacy profile while its terminal daemon outlives the app', () => {
    // The daemon was started with absolute paths into this directory; moving it away
    // would leave the daemon writing into a second, half-empty profile.
    mkdirSync(join(legacy, 'daemon'), { recursive: true })
    writeFileSync(join(legacy, 'daemon', 'daemon-v33.pid'), JSON.stringify({ pid: LIVE_PID }))

    expect(adoptLegacyUserDataDir(current, ['argus'], isLivePid)).toEqual({
      userDataPath: legacy,
      outcome: 'legacy-in-use'
    })
    expect(existsSync(current)).toBe(false)
  })

  it('moves a profile whose daemon record is stale', () => {
    mkdirSync(join(legacy, 'daemon'), { recursive: true })
    writeFileSync(join(legacy, 'daemon', 'daemon-v33.pid'), JSON.stringify({ pid: 999_999 }))

    expect(adoptLegacyUserDataDir(current, ['argus'], isLivePid).outcome).toBe('adopted')
    expect(existsSync(join(current, 'daemon', 'daemon-v33.pid'))).toBe(true)
  })

  it('moves a profile whose recorded owner has exited', () => {
    mkdirSync(legacy)
    writeFileSync(join(legacy, 'orca-runtime.json'), JSON.stringify({ pid: 1717 }))

    expect(adoptLegacyUserDataDir(current, ['argus'], isLivePid).outcome).toBe('adopted')
    expect(existsSync(join(current, 'orca-runtime.json'))).toBe(true)
  })
})
