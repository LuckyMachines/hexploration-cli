# Cross Platform Notes

This CLI is intentionally designed without native Node modules.

## Why this works cross-platform

- No `ffi-napi`, `ref-napi`, or OS-specific bindings
- No browser wallet dependency (MetaMask SDK removed)
- Uses pure JavaScript stack: `viem`, `commander`, `dotenv`

## Runtime Support

- Windows (PowerShell / CMD)
- macOS (zsh/bash)
- Linux (bash/sh)

Node.js requirement: `>=18.18.0`.

## Validation

- `npm test` runs mocked smoke coverage for reads/writes and watch loops.
- `npm run smoke:read` runs live read-only smoke checks against configured RPC.

## Packaging

The CLI is executable directly via Node using `src/cli.js`.
You can publish it as an npm package using the `bin` entry in `package.json`.
