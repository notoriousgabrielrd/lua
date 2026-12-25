import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { resolvePackagedUserDataDir } from './packaged-user-data-dir'

const base = join('/', 'app-data')
const existing =
  (...names: string[]) =>
  (path: string): boolean =>
    names.some((name) => path === join(base, name))

describe('resolvePackagedUserDataDir', () => {
  it('uses the current profile once it exists', () => {
    expect(resolvePackagedUserDataDir(base, existing('lua', 'argus'))).toBe(join(base, 'lua'))
  })

  it('follows a pre-rename profile the app has not moved yet', () => {
    expect(resolvePackagedUserDataDir(base, existing('argus'))).toBe(join(base, 'argus'))
  })

  it('defaults to the current name on a fresh install', () => {
    expect(resolvePackagedUserDataDir(base, existing())).toBe(join(base, 'lua'))
  })
})
