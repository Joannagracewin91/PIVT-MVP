# ZK Privacy Circuits for PIVT

This directory will contain zero-knowledge circuits for privacy-preserving deal verification.

## Planned Features

- **Deal Verification**: Prove deal criteria without revealing sensitive terms
- **Cap Table Privacy**: Verify ownership without exposing full cap table
- **Waterfall Calculations**: Prove distribution correctness privately

## Integration with Guthwine OS

These circuits are powered by the `@guthwine/os-zk-privacy` package from Guthwine Agent OS.

See: https://github.com/Oxford22/Gunthwine/tree/master/packages/zk-privacy

## Setup

```bash
# Install dependencies
npm install @guthwine/os-zk-privacy

# Compile circuits (when added)
npm run compile-circuits
```
