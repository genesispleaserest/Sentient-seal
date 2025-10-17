import { spawn, type ChildProcess } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { access, readFile } from "fs/promises";
import { setTimeout as delay } from "timers/promises";
import { JsonRpcProvider, ContractFactory, type InterfaceAbi } from "ethers";

import { withZkAttest, getMetrics } from "../agent/src/wrapper.js";
import { placeSpotOrder } from "../agent/src/tools.js";
import type { TradePolicy } from "../agent/src/policy.js";

const ANVIL_PORT = process.env.ANVIL_PORT ? Number(process.env.ANVIL_PORT) : 8545;
const RPC_URL = `http://127.0.0.1:${ANVIL_PORT}`;
const ANVIL_CMD = process.platform === "win32" ? "anvil.exe" : "anvil";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const circuitsBuildDir = path.join(repoRoot, "circuits", "build");
const contractsOutDir = path.join(repoRoot, "contracts", "out");

async function main(): Promise<void> {
  await ensureCircuitArtifacts();

  const anvil = await ensureAnvil();
  try {
    const provider = new JsonRpcProvider(RPC_URL);
    const deployer = provider.getSigner(0);

    const { verifierAddress, registryAddress } = await deployContracts(deployer);

    process.env.RPC_URL = RPC_URL;
    process.env.REGISTRY_ADDR = registryAddress;

    console.log(`Verifier deployed at ${verifierAddress}`);
    console.log(`Registry deployed at ${registryAddress}`);

    const policy: TradePolicy = {
      maxAmount: 1_000_000n,
      maxSlippageBps: 50
    };

    const wrappedPlaceOrder = withZkAttest(async (params) => placeSpotOrder(params), policy);

    const passResult = await wrappedPlaceOrder({
      symbol: "ETH/USDC",
      amount: 950_000n,
      price: 100_300n,
      quotePrice: 100_000n,
      execPrice: 100_300n
    });

    console.log("PASS: attested trade", passResult);

    try {
      await wrappedPlaceOrder({
        symbol: "ETH/USDC",
        amount: 1_500_000n,
        price: 100_300n,
        quotePrice: 100_000n,
        execPrice: 100_300n
      });
      console.error("Expected non-compliant trade to fail");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.log(`FAIL (expected): ${message}`);
    }

    console.log("Metrics", getMetrics());
  } finally {
    if (anvil) {
      anvil.kill("SIGINT");
    }
  }
}

async function ensureCircuitArtifacts(): Promise<void> {
  const required = [
    path.join(circuitsBuildDir, "TradeCompliance.wasm"),
    path.join(circuitsBuildDir, "TradeCompliance.zkey")
  ];

  await Promise.all(
    required.map(async (artifact) => {
      try {
        await access(artifact);
      } catch {
        throw new Error(`Missing circuit artifact ${artifact}. Run \"pnpm circuits:build\" first.`);
      }
    })
  );
}

async function ensureAnvil(): Promise<ChildProcess | null> {
  if (await canConnect()) {
    return null;
  }

  const child = spawn(ANVIL_CMD, ["-p", String(ANVIL_PORT)], {
    stdio: "ignore"
  });

  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (await canConnect()) {
      return child;
    }
    await delay(250);
  }

  child.kill("SIGINT");
  throw new Error("Unable to start anvil on port " + ANVIL_PORT);
}

async function canConnect(): Promise<boolean> {
  const provider = new JsonRpcProvider(RPC_URL);
  try {
    await provider.getBlockNumber();
    return true;
  } catch {
    return false;
  }
}

async function deployContracts(signer: any): Promise<{ verifierAddress: string; registryAddress: string }> {
  const verifierArtifact = await readArtifact("Verifier");
  const registryArtifact = await readArtifact("AttestationRegistry");

  const verifierFactory = new ContractFactory(verifierArtifact.abi, verifierArtifact.bytecode, signer);
  const verifierContract = await verifierFactory.deploy();
  await verifierContract.waitForDeployment();
  const verifierAddress = await verifierContract.getAddress();

  const registryFactory = new ContractFactory(registryArtifact.abi, registryArtifact.bytecode, signer);
  const registryContract = await registryFactory.deploy(verifierAddress);
  await registryContract.waitForDeployment();
  const registryAddress = await registryContract.getAddress();

  return { verifierAddress, registryAddress };
}

interface FoundryArtifact {
  abi: InterfaceAbi;
  bytecode: {
    object: string;
  };
}

async function readArtifact(name: string): Promise<{ abi: InterfaceAbi; bytecode: string }> {
  const artifactPath = path.join(contractsOutDir, `${name}.sol`, `${name}.json`);
  try {
    await access(artifactPath);
  } catch {
    throw new Error(`Missing artifact ${artifactPath}. Run \"pnpm contracts:deploy\" first.`);
  }

  const raw = await readFile(artifactPath, "utf8");
  const artifact = JSON.parse(raw) as FoundryArtifact;
  const bytecodeObject = artifact.bytecode?.object;

  if (!bytecodeObject) {
    throw new Error(`Artifact ${artifactPath} does not include bytecode`);
  }

  const bytecode = bytecodeObject.startsWith("0x") ? bytecodeObject : `0x${bytecodeObject}`;

  return {
    abi: artifact.abi,
    bytecode
  };
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
