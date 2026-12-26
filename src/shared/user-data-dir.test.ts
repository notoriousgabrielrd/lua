import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findLegacyUserDataDir, resolvePackagedUserDataDir } from './user-data-dir'

const base = join('/', 'app-data')
const existing =
  (...names: string[]) =>
  (path: string): boolean =>
    names.some((name) => path === join(base, name))

describe('resolvePackagedUserDataDir', () => {
  it('stays on the profile created under the earlier app name', () => {
    expect(resolvePackagedUserDataDir(base, existing('argus'))).toBe(join(base, 'argus'))
  })

  it('ignores an empty current-name directory left beside the real profile', () => {
    expect(resolvePackagedUserDataDir(base, existing('lua', 'argus'))).toBe(join(base, 'argus'))
  })

  it('uses the current name on an install that never had another', () => {
    expect(resolvePackagedUserDataDir(base, existing('lua'))).toBe(join(base, 'lua'))
    expect(resolvePackagedUserDataDir(base, existing())).toBe(join(base, 'lua'))
  })
})

describe('findLegacyUserDataDir', () => {
  it('prefers the oldest name an install could have been created under', () => {
    expect(findLegacyUserDataDir(base, ['argus', 'lua'], existing('lua', 'argus'))).toBe(
      join(base, 'argus')
    )
  })

  it('finds nothing on an install that never had another name', () => {
    expect(findLegacyUserDataDir(base, ['argus'], existing('lua'))).toBeNull()
  })
})
