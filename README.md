#  TokenVault – Upgradeable Smart Contract System (V1 → V3)

##  Overview

This project implements a **production-grade upgradeable smart contract system** using the **UUPS (Universal Upgradeable Proxy Standard)** pattern.

The TokenVault evolves through three versions while preserving all state and ensuring secure upgrade practices.

The system demonstrates:

- Safe contract upgrades
- Storage layout management
- State preservation across versions
- Role-based access control
- Reentrancy protection
- DeFi-style withdrawal controls

---

#  Architecture

- **Proxy Pattern:** UUPS (ERC1967)
- **Upgradeable Contracts:** OpenZeppelin Upgradeable
- **Access Control:** Role-based permissions
- **Security Protections:**
  - `_disableInitializers()`
  - `onlyRole(UPGRADER_ROLE)`
  - ReentrancyGuard
  - Storage gap discipline

Users interact with the **proxy contract**, while logic resides in implementation contracts.

---

#  Version Breakdown

##  V1 – Base Vault

Features:
- Deposit with configurable fee (basis points)
- Withdraw functionality
- Secure initializer
- Role-based upgrade authorization
- Reentrancy protection
- Storage gap for future upgrades

Key Concepts:
- UUPS proxy deployment
- `_authorizeUpgrade()` protection
- State management

---

##  V2 – Yield & Pause Upgrade

New Features:
- Yield generation system
- `claimYield()` function
- Configurable `yieldRate`
- Deposit pause functionality
- `PAUSER_ROLE`

Upgrade Guarantees:
- Balances preserved
- `totalDeposits` preserved
- Roles preserved
- No storage collision

---

##  V3 – Withdrawal Delay & Emergency Mechanism

New Features:
- Withdrawal request system
- Configurable withdrawal delay
- Delayed execution of withdrawals
- Emergency withdrawal bypass
- Structured withdrawal tracking

Upgrade Guarantees:
- Full state preservation from V1 → V2 → V3
- No storage corruption
- Secure execution flow

---

#  Security Features

- Implementation contracts cannot be initialized
- Only `UPGRADER_ROLE` can authorize upgrades
- Only `PAUSER_ROLE` can pause deposits
- ReentrancyGuard protects external transfers
- Storage layout appended safely across versions
- All upgrades tested with state validation

---

#  Testing Coverage

The project includes comprehensive test suites:

- V1 functionality tests
- V1 → V2 upgrade tests
- V2 → V3 upgrade tests
- Security validation tests

Run tests:

```bash
npx hardhat test
```
Expected result:

15 passing

All upgrade scenarios validated.

---

#  Deployment

Deploy V1 (UUPS Proxy):

```bash
npx hardhat run scripts/deploy-v1.js --network localhost
```

Upgrade to V2 and V3 via test suite or upgrade scripts.

---

#  Project Structure

```
contracts/
  ├── TokenVaultV1.sol
  ├── TokenVaultV2.sol
  ├── TokenVaultV3.sol
  └── mocks/
      └── MockERC20.sol

scripts/
  └── deploy-v1.js

test/
  ├── TokenVaultV1.test.js
  ├── upgrade-v1-to-v2.test.js
  ├── upgrade-v2-to-v3.test.js
  └── security.test.js

hardhat.config.js
package.json
README.md
```

---

#  Key Concepts Demonstrated

- UUPS proxy pattern
- Storage gap management
- Upgrade lifecycle engineering
- State-preserving upgrades
- Role-based access control
- Time-based yield calculation
- Withdrawal delay security design
- Emergency withdrawal mechanism

---

#  Upgrade Lifecycle Flow

1. Deploy V1 via UUPS proxy
2. Upgrade proxy to V2
3. Upgrade proxy to V3
4. Validate state preservation
5. Validate security invariants

This mimics real-world DeFi protocol evolution.

---

#  Storage Safety Discipline

- No variable reordering
- Only storage appending
- Gap arrays adjusted correctly
- Upgrade compatibility verified by tests

---

#  Summary

This project demonstrates a complete, production-style upgradeable smart contract lifecycle including:

- Multi-version contract evolution
- Secure initialization
- Controlled upgrade authorization
- Safe storage extension
- DeFi-style withdrawal protection
- Comprehensive upgrade testing

It reflects real-world protocol engineering practices used in major DeFi systems.

---

#  Author

Upgradeable Smart Contract Lifecycle Implementation  
Built using Solidity, Hardhat, and OpenZeppelin Upgradeable Contracts.
