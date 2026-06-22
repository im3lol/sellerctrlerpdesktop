# SellerCtrl Desktop Lab

This folder contains only the isolated Electron runtime for the desktop conversion experiment.

## Safety boundaries

- The desktop runtime does not load `.env` files.
- The shell starts only the isolated SQLite database and its desktop migrations.
- PostgreSQL and the Next.js server are not started yet.
- Renderer navigation is limited to the bundled shell and loopback HTTP URLs.
- Node integration is disabled; the renderer uses a sandboxed preload.
- Desktop data must live outside the source tree.

## Local data path

Development uses:

```text
%LOCALAPPDATA%\SellerCtrl Desktop Lab\
  data\
  files\
  backups\
  logs\
  config\
```

Production will use `%LOCALAPPDATA%\SellerCtrl\`.

## Commands

```powershell
npm run desktop:open
npm run desktop:smoke
npm run desktop:db:smoke
npm run desktop:db:drizzle-smoke
```

`desktop:smoke` opens the isolated shell and closes it automatically. Set
`SELLERCTRL_DESKTOP_CAPTURE` to an absolute PNG path to capture the rendered shell.

`SELLERCTRL_DESKTOP_URL` accepts only `http://127.0.0.1` or `http://localhost` URLs.
It will be used after the local Next.js runtime and SQLite adapter are ready.
