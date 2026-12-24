import { describe, expect, it } from 'vitest'
import {
  resolveGlobalTerminalTabOwners,
  type GlobalTerminalPaneHost,
  type GlobalTerminalTabClaims
} from './global-terminal-tab-host-ownership'

const DOCKED: GlobalTerminalPaneHost = 'docked-page'
const FLOATING: GlobalTerminalPaneHost = 'floating-panel'

function claims(
  entries: Partial<Record<GlobalTerminalPaneHost, Record<string, boolean>>>
): Map<GlobalTerminalPaneHost, GlobalTerminalTabClaims> {
  return new Map(
    Object.entries(entries).map(([host, tabs]) => [
      host as GlobalTerminalPaneHost,
      new Map(Object.entries(tabs))
    ])
  )
}

describe('global terminal tab host ownership', () => {
  it('gives a tab both hosts render to exactly one of them', () => {
    const owners = resolveGlobalTerminalTabOwners(
      claims({ 'docked-page': { a: false }, 'floating-panel': { a: false } }),
      new Map()
    )
    expect(owners.size).toBe(1)
    expect(owners.has('a')).toBe(true)
  })

  it('hands the tab to whichever host has it on screen', () => {
    expect(
      resolveGlobalTerminalTabOwners(
        claims({ 'docked-page': { a: true }, 'floating-panel': { a: false } }),
        new Map([['a', FLOATING]])
      ).get('a')
    ).toBe(DOCKED)
  })

  it('gives a tab both hosts present to the overlay on top', () => {
    expect(
      resolveGlobalTerminalTabOwners(
        claims({ 'docked-page': { a: true }, 'floating-panel': { a: true } }),
        new Map([['a', DOCKED]])
      ).get('a')
    ).toBe(FLOATING)
  })

  it('leaves a background tab with its incumbent so it never remounts', () => {
    // Why: both hosts keep hidden tabs mounted; migrating one on an unrelated
    // re-render would replay its snapshot for nothing.
    expect(
      resolveGlobalTerminalTabOwners(
        claims({ 'docked-page': { a: false }, 'floating-panel': { a: false } }),
        new Map([['a', DOCKED]])
      ).get('a')
    ).toBe(DOCKED)
  })

  it('reassigns when the incumbent stops rendering the tab', () => {
    expect(
      resolveGlobalTerminalTabOwners(
        claims({ 'floating-panel': { a: false } }),
        new Map([['a', DOCKED]])
      ).get('a')
    ).toBe(FLOATING)
  })

  it('drops tabs no host renders any more', () => {
    expect(
      resolveGlobalTerminalTabOwners(claims({ 'docked-page': {} }), new Map([['a', DOCKED]])).size
    ).toBe(0)
  })
})
