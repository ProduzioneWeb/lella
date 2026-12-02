#!/bin/sh
set -eu
export DISPLAY=:99 ACCESSIBILITY_ENABLED=1
mkdir -p "$HOME/.agent-desktop"
chmod 700 "$HOME/.agent-desktop"
rm -f /tmp/.X99-lock /tmp/.X11-unix/X99
Xvfb :99 -screen 0 1280x900x24 -nolisten tcp &
until [ -S /tmp/.X11-unix/X99 ]; do sleep 0.1; done
openbox >/dev/null 2>&1 &
exec bun /app/bridge.mjs
