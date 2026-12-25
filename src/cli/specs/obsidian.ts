import type { CommandSpec } from '../args'
import { GLOBAL_FLAGS } from '../args'

const VAULT_FLAGS = [...GLOBAL_FLAGS, 'vault']

export const OBSIDIAN_READ_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['obsidian', 'vaults'],
    summary: 'List the Obsidian vaults Lua can reach',
    usage: 'luactl obsidian vaults [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: [
      'Vaults the Obsidian desktop app has opened are discovered automatically; `vault-add` registers extra folders.'
    ],
    examples: ['luactl obsidian vaults --json']
  },
  {
    path: ['obsidian', 'vault-add'],
    summary: 'Register a vault folder Obsidian has not opened on this machine',
    usage: 'luactl obsidian vault-add <path> [--name <name>] [--make-default] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'path', 'name', 'make-default'],
    positionalArgs: ['path'],
    examples: ['luactl obsidian vault-add ~/Notes --name Personal --make-default --json']
  },
  {
    path: ['obsidian', 'vault-remove'],
    aliases: [['obsidian', 'vault-rm']],
    destructive: true,
    summary: 'Forget a manually registered vault (the folder is left untouched)',
    usage: 'luactl obsidian vault-remove <vault> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'vault'],
    positionalArgs: ['vault']
  },
  {
    path: ['obsidian', 'vault-default'],
    summary: 'Pick the vault used when a command omits --vault',
    usage: 'luactl obsidian vault-default <vault> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'vault'],
    positionalArgs: ['vault']
  },
  {
    path: ['obsidian', 'info'],
    summary: 'Show note, folder, tag, and dangling-link counts for a vault',
    usage: 'luactl obsidian info [--vault <vault>] [--json]',
    allowedFlags: VAULT_FLAGS,
    examples: ['luactl obsidian info --json']
  },
  {
    path: ['obsidian', 'notes'],
    aliases: [['obsidian', 'list']],
    summary: 'List notes, filtered by folder, tag, frontmatter property, or edit time',
    usage:
      'luactl obsidian notes [--vault <vault>] [--folder <folder>] [--tag <tag>...] [--property <key=value>...] [--has-property <key>...] [--modified-since <7d|iso>] [--name <text>] [--sort modified|created|name|path|size] [--desc] [--limit <n>] [--json]',
    allowedFlags: [
      ...VAULT_FLAGS,
      'folder',
      'tag',
      'property',
      'has-property',
      'modified-since',
      'name',
      'sort',
      'desc',
      'limit'
    ],
    examples: [
      'luactl obsidian notes --tag project --modified-since 7d --json',
      'luactl obsidian notes --folder Meetings --property status=open --limit 20 --json'
    ]
  },
  {
    path: ['obsidian', 'read'],
    aliases: [['obsidian', 'get']],
    summary: 'Read a note with its frontmatter, links, and backlinks',
    usage:
      'luactl obsidian read <note> [--vault <vault>] [--section <heading>] [--no-content] [--no-backlinks] [--json]',
    allowedFlags: [...VAULT_FLAGS, 'note', 'section', 'no-content', 'no-backlinks'],
    positionalArgs: ['note'],
    notes: [
      'A note can be named by vault-relative path, filename, or title; ambiguous names return the candidates.'
    ],
    examples: [
      'luactl obsidian read "Projects/Lua.md" --json',
      'luactl obsidian read Lua --section "## Decisions" --json'
    ]
  },
  {
    path: ['obsidian', 'search'],
    summary: 'Full-text search across the vault',
    usage:
      'luactl obsidian search <query> [--vault <vault>] [--regex] [--case-sensitive] [--folder <folder>] [--tag <tag>...] [--titles-only] [--limit <n>] [--json]',
    allowedFlags: [
      ...VAULT_FLAGS,
      'query',
      'regex',
      'case-sensitive',
      'folder',
      'tag',
      'titles-only',
      'limit'
    ],
    positionalArgs: ['query'],
    examples: [
      'luactl obsidian search "rate limit" --limit 10 --json',
      'luactl obsidian search "^TODO" --regex --folder Work --json'
    ]
  },
  {
    path: ['obsidian', 'links'],
    summary: 'Show a note’s outgoing links and backlinks, or the vault’s dangling links',
    usage: 'luactl obsidian links [<note>] [--vault <vault>] [--unresolved] [--limit <n>] [--json]',
    allowedFlags: [...VAULT_FLAGS, 'note', 'unresolved', 'limit'],
    positionalArgs: ['note'],
    notes: [
      'With --unresolved and no note, reports every link in the vault that resolves to nothing.'
    ],
    examples: [
      'luactl obsidian links "Projects/Lua.md" --json',
      'luactl obsidian links --unresolved --json'
    ]
  },
  {
    path: ['obsidian', 'tags'],
    summary: 'List vault tags with note counts',
    usage: 'luactl obsidian tags [--vault <vault>] [--prefix <prefix>] [--limit <n>] [--json]',
    allowedFlags: [...VAULT_FLAGS, 'prefix', 'limit'],
    examples: ['luactl obsidian tags --prefix project --json']
  },
  {
    path: ['obsidian', 'tree'],
    summary: 'Show the vault folder structure with note counts',
    usage:
      'luactl obsidian tree [--vault <vault>] [--folder <folder>] [--depth <n>] [--include-notes] [--json]',
    allowedFlags: [...VAULT_FLAGS, 'folder', 'depth', 'include-notes'],
    examples: ['luactl obsidian tree --depth 2 --json']
  },
  {
    path: ['obsidian', 'daily'],
    summary: 'Resolve the daily note for a date, optionally creating it',
    usage:
      'luactl obsidian daily [--vault <vault>] [--date <today|yesterday|yyyy-mm-dd>] [--create] [--json]',
    allowedFlags: [...VAULT_FLAGS, 'date', 'create'],
    notes: ['Uses the vault’s Daily Notes settings for folder, filename format, and template.'],
    examples: ['luactl obsidian daily --create --json']
  },
  {
    path: ['obsidian', 'open'],
    summary: 'Open a vault or note in the Obsidian desktop app',
    usage: 'luactl obsidian open [<note>] [--vault <vault>] [--json]',
    allowedFlags: [...VAULT_FLAGS, 'note'],
    positionalArgs: ['note'],
    examples: ['luactl obsidian open "Projects/Lua.md" --json']
  }
]
