/**
 * One mounting host per global-terminal tab.
 *
 * Why: the docked global terminal page and the floating panel render the same
 * sentinel worktree's tabs. When both mount one tab it gets two PaneManagers
 * and two spawned PTYs over a single shared per-tab layout — the layout root
 * ends up on the loser's leaf, and the leftover pane's hidden-delivery mark
 * outlives the view that took it, so main drops every byte of the pane the user
 * is actually looking at. Granting each tab to exactly one host removes both.
 */
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'

export type GlobalTerminalPaneHost = 'docked-page' | 'floating-panel'

/** Topmost surface first: when both hosts present the same tab, the overlay is
 *  the one the user is looking at. */
const HOST_PRIORITY: readonly GlobalTerminalPaneHost[] = ['floating-panel', 'docked-page']

/** tabId → whether this host has that tab on screen right now. */
export type GlobalTerminalTabClaims = ReadonlyMap<string, boolean>

const EMPTY_TAB_IDS: ReadonlySet<string> = new Set()

/**
 * Presenting beats not-presenting, priority breaks a presenting tie, and the
 * incumbent keeps a tab nobody presents — so a background tab never migrates
 * (and remounts) just because the other host re-rendered.
 */
export function resolveGlobalTerminalTabOwners(
  claimsByHost: ReadonlyMap<GlobalTerminalPaneHost, GlobalTerminalTabClaims>,
  previousOwners: ReadonlyMap<string, GlobalTerminalPaneHost>
): Map<string, GlobalTerminalPaneHost> {
  const owners = new Map<string, GlobalTerminalPaneHost>()
  const tabIds = new Set<string>()
  for (const claims of claimsByHost.values()) {
    for (const tabId of claims.keys()) {
      tabIds.add(tabId)
    }
  }
  for (const tabId of tabIds) {
    const claimants = HOST_PRIORITY.filter((host) => claimsByHost.get(host)?.has(tabId))
    const presenting = claimants.filter((host) => claimsByHost.get(host)?.get(tabId) === true)
    if (presenting.length > 0) {
      owners.set(tabId, presenting[0]!)
      continue
    }
    const incumbent = previousOwners.get(tabId)
    owners.set(tabId, incumbent && claimants.includes(incumbent) ? incumbent : claimants[0]!)
  }
  return owners
}

const claimsByHost = new Map<GlobalTerminalPaneHost, GlobalTerminalTabClaims>()
const listeners = new Set<() => void>()
let ownerByTabId: ReadonlyMap<string, GlobalTerminalPaneHost> = new Map()
let ownedTabIdsByHost: ReadonlyMap<GlobalTerminalPaneHost, ReadonlySet<string>> = new Map()

function haveSameTabIds(left: ReadonlySet<string>, right: ReadonlySet<string>): boolean {
  return left.size === right.size && [...left].every((tabId) => right.has(tabId))
}

function reconcileOwnership(): void {
  ownerByTabId = resolveGlobalTerminalTabOwners(claimsByHost, ownerByTabId)
  const next = new Map<GlobalTerminalPaneHost, Set<string>>(
    HOST_PRIORITY.map((host) => [host, new Set<string>()])
  )
  for (const [tabId, host] of ownerByTabId) {
    next.get(host)?.add(tabId)
  }
  const unchanged = HOST_PRIORITY.every((host) =>
    haveSameTabIds(ownedTabIdsByHost.get(host) ?? EMPTY_TAB_IDS, next.get(host)!)
  )
  if (unchanged) {
    return
  }
  ownedTabIdsByHost = next
  for (const listener of listeners) {
    listener()
  }
}

export function claimGlobalTerminalTabs(
  host: GlobalTerminalPaneHost,
  claims: GlobalTerminalTabClaims
): void {
  claimsByHost.set(host, claims)
  reconcileOwnership()
}

export function releaseGlobalTerminalTabs(host: GlobalTerminalPaneHost): void {
  if (!claimsByHost.delete(host)) {
    return
  }
  reconcileOwnership()
}

function subscribeToOwnership(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * The tabs this host may mount a TerminalPane for. `tabs` carries each tab's id
 * and whether this host currently shows it.
 */
export function useGlobalTerminalTabHostOwnership(
  host: GlobalTerminalPaneHost,
  tabs: readonly { id: string; presenting: boolean }[]
): ReadonlySet<string> {
  const claimsKey = tabs.map((tab) => `${tab.id}:${tab.presenting ? 1 : 0}`).join(',')
  const claims = useMemo(
    () => new Map(tabs.map((tab) => [tab.id, tab.presenting])),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- claimsKey is the value identity of `tabs`; depending on the array itself would rebuild the map every render.
    [claimsKey]
  )
  const [ownedTabIds, setOwnedTabIds] = useState<ReadonlySet<string>>(
    () => ownedTabIdsByHost.get(host) ?? EMPTY_TAB_IDS
  )
  // Why layout effects: ownership decides what each host mounts, so it must
  // settle before paint or a freshly opened surface flashes an empty pane slot.
  // Why before the claim effect: the claim's reconcile notifies synchronously,
  // so subscribing later would miss this host's own first grant.
  useLayoutEffect(() => {
    const sync = (): void => setOwnedTabIds(ownedTabIdsByHost.get(host) ?? EMPTY_TAB_IDS)
    const unsubscribe = subscribeToOwnership(sync)
    sync()
    return unsubscribe
  }, [host])
  useLayoutEffect(() => {
    claimGlobalTerminalTabs(host, claims)
  }, [host, claims])
  // Why a separate unmount-only effect: the claim effect above re-runs on every
  // claims change, and releasing there would hand the tab to the other host for
  // one reconcile — a remount per unrelated re-render.
  useEffect(() => () => releaseGlobalTerminalTabs(host), [host])
  return ownedTabIds
}

/** Test seam: module state outlives a single component tree. */
export function _resetGlobalTerminalTabHostOwnershipForTest(): void {
  claimsByHost.clear()
  listeners.clear()
  ownerByTabId = new Map()
  ownedTabIdsByHost = new Map()
}
