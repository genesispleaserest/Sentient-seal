import { spawn } from "child_process";
import { access, mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { buildPoseidon } from "circomlibjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = __dirname;
const buildDir = path.join(baseDir, "build");
const inputsPath = path.join(baseDir, "inputs", "example.json");
const ptauPath = path.join(baseDir, "pot12_final.ptau");
const PNPM_CMD = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

interface ExampleInput {
  amount: string;
  quotePrice: string;
  execPrice: string;
  maxAmount: string;
  maxSlippageBps: string;
}

async function run(command: string, args: string[]): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const proc = spawn(command, args, {
      cwd: baseDir,
      stdio: "inherit"
    });

    proc.on("error", reject);
    proc.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(" ")} exited with code ${code}`));
      }
    });
  });
}

async function runTool(tool: string, args: string[]): Promise<void> {
  await run(PNPM_CMD, ["exec", tool, ...args]);
}

async function ensureFileExists(filePath: string, message: string): Promise<void> {
  try {
    await access(filePath);
  } catch {
    throw new Error(message);
  }
}

async function computeExampleCommit(): Promise<void> {
  const raw = await readFile(inputsPath, "utf8");
  const sample = JSON.parse(raw) as ExampleInput;
  const poseidon = await buildPoseidon();
  const values = [
    BigInt(sample.amount),
    BigInt(sample.quotePrice),
    BigInt(sample.execPrice),
    BigInt(sample.maxAmount),
    BigInt(sample.maxSlippageBps)
  ];
  const commitment = poseidon(values);
  const commitmentBigInt = BigInt(poseidon.F.toString(commitment));
  const commitmentHex = `0x${commitmentBigInt.toString(16)}`;
  const outputPath = path.join(buildDir, "example_commit.json");
  await writeFile(outputPath, JSON.stringify({ commit: commitmentHex }, null, 2), "utf8");
  console.log(`Example commitment written to ${outputPath}`);
}

async function main(): Promise<void> {
  console.log("Preparing build directory...");
  await mkdir(buildDir, { recursive: true });

  console.log("Compiling circuit...");
  await runTool("circom", [
    "TradeCompliance.circom",
    "--r1cs",
    "--wasm",
    "--output",
    "build"
  ]);

  await ensureFileExists(ptauPath, "Missing pot12_final.ptau. Run `pnpm --filter circuits run ptau` first.");
  const r1csPath = path.join(buildDir, "TradeCompliance.r1cs");
  const zkeyPath = path.join(buildDir, "TradeCompliance.zkey");

  console.log("Running Groth16 setup...");
  await runTool("snarkjs", [
    "groth16",
    "setup",
    r1csPath,
    ptauPath,
    zkeyPath
  ]);

  console.log("Exporting verification key...");
  await runTool("snarkjs", [
    "zkey",
    "export",
    "verificationkey",
    zkeyPath,
    path.join(buildDir, "verification_key.json")
  ]);

  console.log("Exporting Solidity verifier...");
  await runTool("snarkjs", [
    "zkey",
    "export",
    "verifier",
    zkeyPath,
    path.join(buildDir, "TradeCompliance.verifier.sol")
  ]);

  console.log("Computing sample commitment...");
  await computeExampleCommit();

  console.log("Circuit build complete.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
