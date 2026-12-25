export type OrchestrationCliCommand = 'luactl' | 'orca'

/**
 * The CLI command name an orchestration terminal should type.
 *
 * Upstream branched here between `orca` and `orca-ide`: packaged Linux had to install as
 * `orca-ide` because GNOME's Orca screen reader owns `/usr/bin/orca`. The command is
 * `luactl` rather than `lua` because `lua` is the Lua language interpreter, and that holds
 * on every platform — so local, WSL, and SSH remote ship one name with no branching.
 *
 * `'orca'` stays in the type because it is a wire value: an older peer can still send it
 * over RPC, and callers must keep accepting it.
 */
export function resolveTerminalOrchestrationCliCommand(): OrchestrationCliCommand {
  return 'luactl'
}
