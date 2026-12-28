# @crossmint/wallets-sdk

Typescript SDK for creating and managing [Crossmint Wallets](https://docs.crossmint.com) on EVM, Solana, and Stellar chains.

## Prerequisites

Get a Crossmint API key from the [developer console](https://docs.crossmint.com/introduction/platform/api-keys). Ensure your key has the **Wallet API** scopes enabled, including `wallets.fund` for `stagingFund`.

- **Client-side** (browser): Use a client API key
- **Server-side** (Node.js): Use a server API key

## Installation

```bash
npm install @crossmint/wallets-sdk
# or
pnpm add @crossmint/wallets-sdk
# or
yarn add @crossmint/wallets-sdk
```

## Quick Start

### Server-side (Node.js)

```ts
import { createCrossmint, CrossmintWallets } from "@crossmint/wallets-sdk";

const crossmint = createCrossmint({ apiKey: "<YOUR_SERVER_API_KEY>" });
const wallets = CrossmintWallets.from(crossmint);

// Create a wallet with a server signer
const wallet = await wallets.createWallet({
  chain: "base-sepolia",
  recoveryMethods: [{ type: "server", secret: "<RECOVERY_SECRET>" }],
});

console.log(wallet.address);

// Staging only: mint USDXM, Crossmint's test stablecoin, into the wallet
await wallet.stagingFund(10);

// Send tokens
const tx = await wallet.send("0xRecipientAddress", "usdxm", "10");
console.log(tx.explorerLink);
```

### Client-side (Headless)

For client-side usage without React, you can use the SDK directly with a user JWT. In staging, get it from Crossmint Auth (`@crossmint/client-sdk-auth`); in production, or when your app already has an auth provider, use that provider's JWT:

```ts
import { createCrossmint, CrossmintWallets } from "@crossmint/wallets-sdk";

const crossmint = createCrossmint({ apiKey: "<YOUR_CLIENT_API_KEY>" });
crossmint.setJwt("<USER_JWT>");

const wallets = CrossmintWallets.from(crossmint);

const wallet = await wallets.getWallet({ chain: "base-sepolia" });
console.log(wallet.address);
```

> For React apps, use [`@crossmint/client-sdk-react-ui`](https://www.npmjs.com/package/@crossmint/client-sdk-react-ui) which provides `CrossmintWalletProvider`, hooks, and built-in UI for OTP and passkey flows.

## Creating a Wallet

### Server signer

Create a wallet with a server key as a recovery method:

```ts
import { createCrossmint, CrossmintWallets } from "@crossmint/wallets-sdk";

const crossmint = createCrossmint({ apiKey: "<YOUR_SERVER_API_KEY>" });
const wallets = CrossmintWallets.from(crossmint);

const wallet = await wallets.createWallet({
  chain: "base-sepolia",
  recoveryMethods: [{ type: "server", secret: "<RECOVERY_SECRET>" }],
});

console.log(wallet.address);
```

### External wallet signer

Bring your own key (MetaMask, KMS, etc.):

```ts
const wallet = await wallets.createWallet({
  chain: "base-sepolia",
  recoveryMethods: [
    {
      type: "external-wallet",
      address: "0xYourWalletAddress",
      onSign: async (message: string) => {
        // Sign the message with your wallet/KMS and return the signature
        return await yourWallet.signMessage({ message: { raw: message as `0x${string}` } });
      },
    },
  ],
});
```

### Device signer (browser / React Native)

Device signers use hardware-backed P256 keys for frictionless client-side signing. They must be created on the client and can be passed to the server at wallet creation time:

```ts
// Client: generate a device signer descriptor
const { createDeviceSigner } = useWallet();
const deviceSigner = await createDeviceSigner();
// Send deviceSigner to your server
```

```ts
// Server: create the wallet with the device signer pre-registered
const wallet = await wallets.createWallet({
  chain: "base-sepolia",
  owner: "email:user@example.com",
  recoveryMethods: [{ type: "email", email: "user@example.com" }],
  signers: [deviceSigner],
});
```

> Device signers are **browser and React Native only** — not available in Node.js. See the [Server-Side Wallet with Device Signer](https://docs.crossmint.com/wallets/guides/signers/device-signer-server-wallet) guide for the full pattern.

In the browser, a device signer can ask the user for a fingerprint, face or screen lock before it signs. Set the policy when you create the key storage, or with the `deviceSigner` prop of `CrossmintWalletProvider` in React:

```ts
// "none" (default), "always", or "session" with a duration in seconds
const storage = new IframeDeviceSignerKeyStorage(apiKey, { biometricPolicy: "session", biometricExpirationTime: 300 });
```

The policy is fixed when the key is created. Keys that already exist keep their policy. React Native does not support this option yet.

### Retrieving an existing wallet

```ts
// Client-side
const wallet = await wallets.getWallet({ chain: "base-sepolia" });
```

```ts
// Server-side — requires a wallet locator
const wallet = await wallets.getWallet("0xWalletAddress", {
  chain: "base-sepolia",
});
```

## Core Concepts

### Signers

Wallets SDK uses a two-tier signer model:

- **Recovery method** — High-security, used for wallet recovery and adding new signers. Supports email OTP, phone OTP, external wallet, or server key.
- **Operational signer** — Low-friction, used for day-to-day signing. Supports server key, external wallet, passkey, and device (browser/mobile only). For server-side (Node.js) usage, use a **server** or **external-wallet** signer.

When no operational signer is available, the recovery method automatically serves as a fallback for signing.

## Usage

### Balances

```ts
const balances = await wallet.balances();

console.log(balances.nativeToken.amount);
console.log(balances.usdc.amount);
```

For wallets with a card, each token also reports how its balance splits:

-   `available`: what can be spent now
-   `locked`: pending card charges
-   `inTransit`: funds moving between the wallet and the card that the card provider has not reflected yet
-   `accounts`: the same split for the wallet and for each card. Only card accounts have `inTransit`. Each card also reports `creditLimit`: the most it can spend, as set by the card provider

`available + inTransit` is the total the user holds while funds move.

```ts
const { usdc } = await wallet.balances();
console.log(usdc.available?.amount, usdc.inTransit?.amount);
```

### Send Tokens

```ts
const tx = await wallet.send("0xRecipient", "usdc", "100");
console.log(tx.explorerLink);
```

### Transfers

```ts
const transfers = await wallet.transfers({
  tokens: "usdc",
  status: "successful",
});
```

### NFTs

```ts
const nfts = await wallet.nfts({ perPage: 10, page: 1 });
```

### Chain-Specific Transactions

```ts
import { EVMWallet, SolanaWallet, StellarWallet } from "@crossmint/wallets-sdk";

// EVM — smart contract interaction
const evmWallet = EVMWallet.from(wallet);
const tx = await evmWallet.sendTransaction({
  to: "0xContractAddress",
  abi: contractAbi,
  functionName: "mint",
  args: [1],
  value: 0n,
});

// EVM — sign a message
const sig = await evmWallet.signMessage({ message: "Hello" });

// EVM — viem public client
const client = evmWallet.getViemClient();

// Solana
const solWallet = SolanaWallet.from(wallet);
const solTx = await solWallet.sendTransaction({
  serializedTransaction: "<base64-encoded-transaction>",
});

// Stellar
const stellarWallet = StellarWallet.from(wallet);
const stellarTx = await stellarWallet.sendTransaction({
  contractId: "C...",
  method: "transfer",
  args: { to: "G...", amount: "1000000" },
});
```

### Signer Management

```ts
// Add a new signer
await wallet.addSigner({ type: "server", secret: "<SECRET>" });

// List signers
const signers = await wallet.signers();
console.log(signers); // [{ type: "server", locator: "server:...", status: "success" }, ...]

// Set the active signer (required after getWallet server-side)
await wallet.useSigner({ type: "server", secret: "<SECRET>" });
```

### Transaction Approval (Prepare-Only Mode)

For flows that require multi-step approval:

```ts
// Create a transaction without auto-approving
const pendingTx = await wallet.send("0xRecipient", "usdc", "10", {
  prepareOnly: true,
});
console.log(pendingTx.transactionId);

// Approve later
const result = await wallet.approve({
  transactionId: pendingTx.transactionId,
});
```

## Signer Types

| Type | Use Case | Platforms |
|---|---|---|
| `device` | Hardware-backed, no OTP. **Browser and React Native only** — not available in Node.js. | Browser, React Native |
| `server` | Server-side automated operations (AI agents, backends). | Node.js |
| `email` | OTP-based recovery method. | All |
| `phone` | OTP-based recovery method. | All |
| `passkey` | WebAuthn/FIDO2 biometric signer on EVM, Solana and Stellar. On Solana it can be a signer but not a recovery method. | Browser, React Native (set the `passkeys` prop on `CrossmintWalletProvider`) |
| `external-wallet` | Bring-your-own key (MetaMask, KMS, etc). | All |

## Tempo Account (Node.js only)

`createTempoAccount` derives a plain secp256k1 account on Tempo from a secret in the server signer format, for services that need a key-based sender rather than a smart wallet. It returns a `viem/tempo` root account. Its address differs from every wallet signer of the same secret, and the wallet has no control over it.

```ts
import { createTempoAccount } from "@crossmint/wallets-sdk/tempo";

const account = createTempoAccount({
  secret: "<SECRET>",
  projectId: "<PROJECT_ID>",
  environment: "staging",
});
```

Limits:
- The key can't be rotated or recovered. Whoever holds the secret controls the account.
- Keep only a small balance in it, and top it up from your wallet when needed.
- Use a secret that is not a signer on any wallet. Anyone with a wallet's signer secret controls that wallet as well, so a leak would expose more than the small balance.
- Never add this account's address as a signer or recovery method of a wallet.
- It signs whatever it is given. Never let it sign a key authorization or EIP-7702 authorization that another party supplies, since that hands over control of the account.
- The raw key bytes are zeroed after use, but the key string inside the returned account can't be wiped from memory.
- It throws in a browser.

## React / React Native

For React applications, use [`@crossmint/client-sdk-react-ui`](https://www.npmjs.com/package/@crossmint/client-sdk-react-ui) which provides wallet providers, hooks (`useWallet`, `useWalletOtpSigner`), and built-in UI for OTP and passkey flows.

For React Native, see [`@crossmint/client-sdk-react-native-ui`](https://www.npmjs.com/package/@crossmint/client-sdk-react-native-ui).

## Documentation

- [Crossmint Wallets Docs](https://docs.crossmint.com)
- [SDK Reference](https://docs.crossmint.com/sdk-reference/wallets)

## License

Apache-2.0
