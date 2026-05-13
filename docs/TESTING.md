# Testing

This project uses three testing layers.

## 1) Mocked Smoke (Fast, Deterministic)

Validates command behavior with mocked viem clients.

```bash
npm test
# or
npm run smoke:mock-write
```

Coverage includes:

- read command result shapes
- write command transaction flow plumbing
- bounded watch loop behavior

## 2) Live Read Smoke (Real Chain, No Signer Required)

Verifies ABI loading, deployments wiring, and live read paths.

```bash
npm run smoke:read
```

Configurable via:

- `NETWORK`
- `RPC_URL`
- `XENOVOYA_ROOT`
- `SMOKE_GAME_ID`

## 3) Anvil E2E (Real Writes, Unique Local Port)

Starts Anvil on a unique free port, deploys contracts with Foundry, generates a temporary `deployments.json`, then runs a full CLI flow.

```bash
npm run test:e2e:anvil
```

Flow includes:

- `status`
- `games create`
- `games join`
- loop progression until submission phase
- `player info`
- `actions submit`
- `map snapshot`
- `game watch`

The harness also applies defensive role grants after deployment to avoid local wiring gaps in the current deploy script, then runs the CLI scenario.

### Requirements for Anvil E2E

- `anvil` in PATH
- `forge` in PATH
- local `xenovoya` repo with buildable contracts

### Port Isolation

The e2e harness dynamically picks a free local port, so it does not collide with other running Anvil instances.

## Suggested CI Strategy

- Run mocked smoke on every push.
- Run live read smoke on scheduled builds or pre-release checks.
- Run Anvil e2e on main branch merges or release candidates.
