# SellerCtrl Desktop Lab

This folder contains only the isolated Electron runtime for the desktop conversion experiment.

## Safety boundaries

- The desktop runtime does not load `.env` files.
- The default shell starts only the isolated SQLite database and its desktop migrations.
- `desktop:dev` starts Next.js on a private random loopback port and never starts PostgreSQL.
- Desktop Next.js startup refuses project `.env*` files other than `.env.example`.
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
npm run desktop:dev
npm run desktop:smoke
npm run desktop:next:smoke
npm run desktop:next:flow-smoke
npm run desktop:db:smoke
npm run desktop:db:drizzle-smoke
```

`desktop:smoke` opens the isolated shell and closes it automatically. Set
`SELLERCTRL_DESKTOP_CAPTURE` to an absolute PNG path to capture the rendered shell.

`desktop:next:smoke` verifies the real local setup page. `desktop:next:flow-smoke`
requires an explicitly supplied empty `SELLERCTRL_DESKTOP_DATA_DIR` and verifies
setup, SQLite persistence, local login, and the first authenticated Desktop page.

Authenticated Desktop routes reuse the same SellerCtrl sidebar, topbar, navigation,
brand tokens, and responsive behavior as the web application. Desktop links stay
inside the local `/desktop/*` workspace while module data adapters are migrated.

`SELLERCTRL_DESKTOP_URL` accepts only `http://127.0.0.1` or `http://localhost` URLs
for explicit development overrides. Normal `desktop:dev` chooses its own free port.
