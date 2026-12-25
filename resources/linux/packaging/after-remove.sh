#!/bin/bash
# Why: remove the PATH symlink that after-install.sh created, but only if it
# still points into a Lua install dir — never delete an unrelated
# /usr/bin/luactl a user or other package may own.
set -e

link="/usr/bin/luactl"

if [ -L "$link" ]; then
  target="$(readlink "$link" || true)"
  case "$target" in
    /opt/Lua/*|/opt/lua/*|/opt/lua-desktop/*)
      rm -f "$link"
      ;;
  esac
fi

exit 0
