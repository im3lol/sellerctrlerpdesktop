/* eslint-disable @typescript-eslint/no-require-imports -- Sandboxed Electron preload uses CommonJS. */
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld(
  "sellerCtrlDesktop",
  Object.freeze({
    isDesktop: true,
    platform: process.platform,
    versions: Object.freeze({
      chrome: process.versions.chrome,
      electron: process.versions.electron,
    }),
  }),
);
