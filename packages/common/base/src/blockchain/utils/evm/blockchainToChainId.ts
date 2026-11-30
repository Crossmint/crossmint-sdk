import type { EVMBlockchainIncludingTestnet } from "../../types/evm";

export const BLOCKCHAIN_TO_CHAIN_ID: Record<EVMBlockchainIncludingTestnet, number> = {
    ethereum: 1,
    polygon: 137,
    bsc: 56,
    optimism: 10,
    arbitrum: 42161,
    base: 8453,
    zora: 7777777,
    arbitrumnova: 42170,
    "ethereum-sepolia": 11155111,
    "polygon-amoy": 80002,
    "bsc-testnet": 97,
    "optimism-sepolia": 11155420,
    "base-sepolia": 84532,
    "arbitrum-sepolia": 421614,
    "zora-sepolia": 999999999,
    "hypersonic-testnet": 675852,
    chiliz: 88888,
    shape: 360,
    apechain: 33139,
    mantle: 5000,
    curtis: 33111,
    "mantle-sepolia": 5003,
    flow: 1230,
    "flow-testnet": 1231,
    arc: 5042,
    "arc-testnet": 5042002,
    tempo: 4217,
    "tempo-testnet": 42431,
    avalanche: 43114,
    "avalanche-fuji": 43113,
    celo: 42220,
    "celo-sepolia": 11142220,
    "robinhood-chain": 4663,
    "robinhood-chain-testnet": 46630,
};

export function blockchainToChainId(blockchain: EVMBlockchainIncludingTestnet) {
    return BLOCKCHAIN_TO_CHAIN_ID[blockchain];
}
