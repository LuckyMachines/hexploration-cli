# Architecture

This CLI is a contract-first tool for the latest local `xenovoya` repo.

## Goals

- Cross-platform runtime (Windows/macOS/Linux)
- No native Node modules
- Deterministic command behavior with JSON output support
- Support both read-only workflows and signer-backed writes

## Module Layout

- `src/cli.js`: command registration and top-level routing.
- `src/core/contracts.js`: loads ABIs and address mappings from `<XENOVOYA_ROOT>/abi` and `deployments.json`.
- `src/core/config.js`: resolves runtime options, RPC client, signer, and shared context.
- `src/core/xenovoya.js`: contract read/write helpers and numeric/address utilities.
- `src/core/actions.js`: gameplay action enum mapping for action submission.
- `src/core/output.js`: JSON/text output handling.
- `src/commands/*`: individual command handlers.

## Runtime Context

Each command receives a context object with:

- network and RPC details
- loaded contract addresses/ABIs
- `publicClient` for reads
- optional `walletClient` + `account` for writes

Command handlers are pure-ish from that context and return structured results (used by tests and smoke scripts).

## Contract Source of Truth

This CLI reads contracts from the local `xenovoya` repo rather than npm snapshots.

Required deployment keys (per network):

- `GAME_REGISTRY`
- `XENOVOYA_BOARD`
- `XENOVOYA_CONTROLLER`
- `GAME_SUMMARY`
- `PLAYER_SUMMARY`
- `GAME_QUEUE`
- `GAME_SETUP`
- `GAMEPLAY`
- `GAME_EVENTS`

## Command Families

- `status`: chain + game state summary
- `games`: list/create/join
- `actions`: submit action payloads
- `player`: per-player game state
- `map`: board snapshot rendering
- `game`: watch/polling utilities
- `loop`: upkeep + mock VRF progression
- `interactive`: menu-driven operator flow

## Testing Layers

- Mocked smoke tests: deterministic read/write behavior with mocked clients.
- Live read smoke: verifies real network wiring and ABI/deployment loading.
- Anvil e2e: spins up local chain on a unique port, deploys contracts, and executes real CLI flows.
