---
name: luactl-emulator
description: >
  Control a mobile (iOS) emulator / simulator stream from inside Lua using the `luactl` CLI.
  Use for taps, gestures, typing, hardware buttons, camera injection, permissions, accessibility tree, and more — all while seeing the live view in Lua's emulator pane.
  Prefer this over raw `npx serve-sim` or direct simctl when running agents inside Lua (the luactl surface handles device scoping, helper lifecycle, and worktree context).
  Complements the luactl-cli skill for terminals, worktrees, and the built-in browser.
license: Apache-2.0
---

# Lua Emulator

This file is a discovery stub, not the usage guide. The full, version-matched Lua emulator
reference is served by the `luactl` binary itself — kept out of this file on purpose so it can
never drift from the binary that will actually run your commands.

Engage Lua whenever you drive a mobile (iOS) emulator / simulator stream from inside the
Lua app: taps, gestures, typing, hardware buttons, camera injection, runtime permissions,
the accessibility tree, and more — all while the live view stays in Lua's emulator pane.
Prefer this over raw `serve-sim` or direct `simctl` when running agents inside Lua, which
handles device scoping, helper lifecycle, and worktree context for you. It complements the
luactl-cli skill for terminals, worktrees, and the built-in browser.

## Resolve the CLI for this session

Choose the executable once and reuse it for every later command:

- If the `ORCA_CLI_COMMAND` environment variable is set, use its value. Lua exports this
  for managed WSL sessions.
- Otherwise, in a dev checkout whose session exposes `ORCA_DEV_REPO_ROOT`, use `luactl-dev`.
- Otherwise, use `luactl`, which is the command name on every platform.

If you find a bare `orca` on PATH, it is not this CLI: that is the GNOME Orca screen reader
(`/usr/bin/orca`), and running it starts speech on the user's machine. A bare `lua` is not it either: that is the Lua
language interpreter.

Below, `ORCA` is a placeholder for the executable you resolved. Substitute it before
running anything; do not create a shell variable or run `ORCA` literally. This works the
same way in POSIX shells, PowerShell, and cmd.exe.

If the selected executable cannot run, report its exact error and stop. Do not fall through
to another executable, which could silently target a different Lua build.

## Load the full guide before running Lua commands

```text
ORCA skills get luactl-emulator
```

That prints the complete, version-matched guide for the exact binary that will handle your
next commands — booting devices, taps and gestures, typing, hardware buttons, camera
injection, permissions, and the accessibility tree. Read it first, then run the specific
command you need.

Don't guess subcommands or flags from memory or from a cached copy of this stub. They
change between Lua releases, and this file deliberately no longer lists them. Confirm the
app is up with `ORCA status --json` (start it with `ORCA open --json` if needed), and
prefer `--json` for agent-driven calls.

## If an older Lua does not recognize `skills get`

Use this fallback only when the selected binary explicitly reports that `skills get` is an
unknown command. Another failure is not proof of an older binary; report it rather than
guessing or changing executables. For a confirmed pre-guide binary, use only this bounded,
read-only bootstrap to orient. Do not dead-end and do not invent commands:

```text
ORCA status --json
ORCA emulator list --json
```

Then tell the user that updating Lua restores the full, version-matched guide via
`ORCA skills get luactl-emulator`. Beyond these commands, ask the user rather than guessing a
command surface this older binary may not support.
