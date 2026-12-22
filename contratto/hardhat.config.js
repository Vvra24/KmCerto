import hardhatToolboxMochaEthersPlugin from "@nomicfoundation/hardhat-toolbox-mocha-ethers";
import { configVariable, defineConfig } from "hardhat/config";

export default defineConfig({
  plugins: [hardhatToolboxMochaEthersPlugin],
  solidity: {
    version: "0.8.37",
    // L'ottimizzatore riduce il gas; 200 è il valore usuale di runs.
    settings: { optimizer: { enabled: true, runs: 200 } },
  },
  networks: {
    // Il nodo e la chiave di Sepolia stanno in un file cifrato fuori dal repository, scritto da npm run chiavi:sepolia.
    sepolia: {
      type: "http",
      chainType: "l1",
      url: configVariable("SEPOLIA_RPC_URL"),
      accounts: [configVariable("SEPOLIA_PRIVATE_KEY")],
    },
  },
});
