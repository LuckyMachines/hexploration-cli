# Xenovoya CLI

Cross-platform, functional CLI for the latest local `xenovoya` contracts.

## What This Repo Is

- Real command-line interface (not a prompt-only facade)
- Contract-first tooling for create/join/submit/status/automation flows
- Built against your local `xenovoya` `abi/` and `deployments.json`

## Highlights

- Works on Windows, macOS, Linux
- No native Node modules
- Uses `viem` for reads/writes
- Supports `--json` and JSON-lines output
- Includes interactive mode
- Includes three testing layers: mocks, live Sepolia reads, Anvil e2e writes

## Quick Start

```bash
npm install
node src/cli.js --help
```

Default assumptions:

- `xenovoya` repo is located at `../xenovoya`
- network defaults to `sepolia`

## Runtime Config

Global options:

- `--hex-root <path>`
- `--network <name>`
- `--rpc-url <url>`
- `--private-key <hex>`
- `--json`

Environment variables:

- `XENOVOYA_ROOT`
- `NETWORK`
- `RPC_URL`
- `PRIVATE_KEY`

PowerShell example:

```powershell
$env:XENOVOYA_ROOT="C:\path\to\xenovoya"
$env:NETWORK="sepolia"
$env:RPC_URL="https://ethereum-sepolia-rpc.publicnode.com"
$env:PRIVATE_KEY="0x..."
node src/cli.js status
```

## Command Examples

```bash
# interactive mode
node src/cli.js interactive

# read status
node src/cli.js status --game-id 1

# list games
node src/cli.js games list

# create and join
node src/cli.js games create --players 1 --private-key 0x...
node src/cli.js games join --game-id 1 --private-key 0x...

# player state and map
node src/cli.js player info --game-id 1 --private-key 0x...
node src/cli.js map snapshot --game-id 1

# watch updates
node src/cli.js game watch --game-id 1 --interval 2 --iterations 10 --json-lines

# submit and tick loop
node src/cli.js actions submit --game-id 1 --action Idle --private-key 0x...
node src/cli.js loop tick --private-key 0x...
```

## Testing Matrix

### 1) Mocked smoke tests

```bash
npm test
# or
npm run smoke:mock-write
```

### 2) Live read smoke (Sepolia or configured network)

```bash
npm run smoke:read
```

Optional env overrides:

- `SMOKE_GAME_ID`
- `NETWORK`
- `RPC_URL`
- `XENOVOYA_ROOT`

### 3) Full Anvil e2e (unique port, real writes)

```bash
npm run test:e2e:anvil
```

This starts Anvil on a free port, deploys contracts with Foundry, and runs an end-to-end CLI flow.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Command Reference](docs/COMMAND_REFERENCE.md)
- [Configuration](docs/CONFIGURATION.md)
- [Testing](docs/TESTING.md)
- [Legacy Cleanup Notes](docs/LEGACY_CLEANUP.md)
- [Cross Platform Notes](CROSS_PLATFORM.md)

## Notes

- Read commands do not require a private key.
- Write commands require `--private-key` or `PRIVATE_KEY`.
- Contract wiring is loaded from `<XENOVOYA_ROOT>/deployments.json`.
- ABIs are loaded from `<XENOVOYA_ROOT>/abi`.
