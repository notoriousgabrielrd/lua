import type { CommandSpec } from '../args'
import { GLOBAL_FLAGS } from '../args'

export const JIRA_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['jira', 'status'],
    summary: 'Show the connected Jira site and account',
    usage: 'luactl jira status [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    examples: ['luactl jira status', 'luactl jira status --json']
  },
  {
    path: ['jira', 'project', 'list'],
    summary: 'List Jira projects on the connected site',
    usage: 'luactl jira project list [--site <siteId>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'site'],
    examples: ['luactl jira project list', 'luactl jira project list --json']
  },
  {
    path: ['jira', 'type', 'list'],
    summary: 'List issue types available in a Jira project',
    usage: 'luactl jira type list --project <key|id> [--site <siteId>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'project', 'site'],
    examples: ['luactl jira type list --project AB', 'luactl jira type list --project AB --json']
  },
  {
    path: ['jira', 'create'],
    summary: 'Create a Jira issue',
    usage:
      'luactl jira create --project <key|id> --type <name|id> --title <title> [--body <text> | --body-file <path|->] [--site <siteId>] [--dry-run] [--json]',
    allowedFlags: [
      ...GLOBAL_FLAGS,
      'project',
      'type',
      'title',
      'body',
      'body-file',
      'site',
      'dry-run'
    ],
    examples: [
      'luactl jira create --project AB --type Tarefa --title "Fix recurrence update" --body-file card.md',
      'cat card.md | luactl jira create --project AB --type Bug --title "Series edit drops fields" --body-file -',
      'luactl jira create --project AB --type Tarefa --title "Draft" --body-file card.md --dry-run'
    ]
  }
]
