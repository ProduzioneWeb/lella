# Desktop extension to the pinned, isolated OpenBot computer.
FROM lella-openbot-computer:b6932d3-v1
RUN apt-get update && apt-get install -y --no-install-recommends xvfb openbox dbus-x11 at-spi2-core \
 && npm install --global agent-desktop@1.2.0 \
 && rm -rf /var/lib/apt/lists/* /root/.npm
ENV DISPLAY=:99 ACCESSIBILITY_ENABLED=1
COPY deployment/openbot/desktop-start.sh /app/desktop-start.sh
COPY deployment/openbot/desktop.mjs /app/desktop.mjs
COPY deployment/openbot/bridge.mjs /app/bridge.mjs
RUN bun -e 'const p="src/profiles.ts";let s=await Bun.file(p).text();s=s.replace("args: [...LAUNCH_ARGS,", "args: [...LAUNCH_ARGS, \"--force-renderer-accessibility\",");if(!s.includes("--force-renderer-accessibility"))throw Error("Launch contract changed");await Bun.write(p,s);'
RUN bun -e 'const p="src/browser-runtime.ts";let s=await Bun.file(p).text();const old="useVirtualDisplay: platform === \"linux\" && mode === \"headed\",";if(!s.includes(old))throw Error("Display contract changed");await Bun.write(p,s.replace(old,"useVirtualDisplay: false,"));'
CMD ["dbus-run-session","--","sh","/app/desktop-start.sh"]
