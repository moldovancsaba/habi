import { execFileSync, spawnSync } from "node:child_process";

function run(command, args) {
  return execFileSync(command, args, { encoding: "utf8" }).trim();
}

function runCollectingOutput(command, args) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
  if (result.error || result.status !== 0)
    fail(`${command} failed while collecting its deployment receipt`);
  return `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
}

function fail(message) {
  console.error(`Production release stopped: ${message}`);
  process.exit(1);
}

const branch = run("git", ["branch", "--show-current"]);
const sha = run("git", ["rev-parse", "HEAD"]);
if (branch !== "main")
  fail(`checked out branch is ${branch || "detached"}, expected main`);
if (
  run("git", ["status", "--porcelain", "--untracked-files=all"]) ||
  run("git", ["diff", "--cached", "--name-only"])
)
  fail("tracked working tree has local changes");

const mainSha = run("git", ["ls-remote", "origin", "refs/heads/main"]).split(
  "\t",
)[0];
if (!mainSha || mainSha !== sha)
  fail(
    `local SHA ${sha} does not match origin/main (${mainSha || "unavailable"})`,
  );

const repository = run("gh", [
  "repo",
  "view",
  "--json",
  "nameWithOwner",
  "--jq",
  ".nameWithOwner",
]);
const runs = JSON.parse(
  run("gh", [
    "run",
    "list",
    "--repo",
    repository,
    "--workflow",
    "contracts.yml",
    "--commit",
    sha,
    "--limit",
    "20",
    "--json",
    "headSha,status,conclusion",
  ]),
);
const successfulRun = runs.find(
  (item) =>
    item.headSha === sha &&
    item.status === "completed" &&
    item.conclusion === "success",
);
if (!successfulRun) fail(`CI / web has not succeeded for exact commit ${sha}`);

console.log(`CI passed for ${sha}; creating the Production deployment.`);
const deploymentOutput = runCollectingOutput("vercel", [
  "deploy",
  "--prod",
  "--yes",
]);
const deploymentUrl = deploymentOutput.match(
  /Production:\s+(https:\/\/[^\s]+)/,
)?.[1];
if (!deploymentUrl)
  fail("Vercel completed without returning a recognizable Production URL");
console.log(`Production deployment: ${deploymentUrl}`);

const productionAliases = [
  "habigoal.com",
  "www.habigoal.com",
  "habi.doneisbetter.com",
];
for (const alias of productionAliases) {
  run("vercel", ["alias", "set", deploymentUrl, alias, "--scope", "narimato"]);
  console.log(`Production alias set: ${alias}`);
}

async function verifyProductionAlias() {
  const checks = [
    ["/api/health", 200],
    ["/api/ready", 200],
    ["/api/kidex/access", 401],
  ];
  for (const [path, expectedStatus] of checks) {
    let response;
    let lastStatus = "unavailable";
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        response = await fetch(
          `https://habigoal.com${path}?release=${encodeURIComponent(sha)}`,
          { cache: "no-store", signal: AbortSignal.timeout(10000) },
        );
        lastStatus = response.status;
        if (response.status === expectedStatus) break;
      } catch (error) {
        lastStatus = error instanceof Error ? error.message : "request failed";
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
    if (!response || response.status !== expectedStatus)
      fail(
        `Production alias check ${path} returned ${lastStatus}; expected HTTP ${expectedStatus}`,
      );
    console.log(`Production alias verified: ${path} HTTP ${expectedStatus}`);
  }
}

await verifyProductionAlias();
