# Legacy Cleanup

This repo was reworked from a legacy Web3/MetaMask + native-module CLI into a pure Node + viem architecture.

## Removed Legacy Artifacts

- Native prebuild bundle directory: `prebuilds/`
- Legacy gas profiling artifact: `gas-report.json`
- Legacy wrapper entrypoint directory: `bin/`
- Old monolithic command/runtime files (web3/ethers hybrid)
- Old rendering and test files tied to legacy map/player display pipeline

## Removed Legacy Dependencies

- `@luckymachines/game-core` (runtime dependency for ABI/address source)
- `@metamask/sdk`
- `web3`
- `ethers`
- `ffi-napi`, `ref-napi`, `ref-struct-di`
- `esm`, `arg`, `chalk`, and related packaging stack

## Current Stack

- `viem`
- `commander`
- `dotenv`

## Why Cleanup Matters

- simpler installs on all OSes
- no native compilation path
- consistent behavior across local/dev/CI
- direct compatibility with latest local `xenovoya` ABIs and deployments
