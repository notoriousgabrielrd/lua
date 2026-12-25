export function getOrcaCliCommandNameForPlatform(platform: NodeJS.Platform): string {
  if (platform === 'linux') {
    return 'luactl'
  }
  if (platform === 'win32') {
    return 'luactl.cmd'
  }
  return 'luactl'
}
