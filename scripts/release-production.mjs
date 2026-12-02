import { execFileSync } from "node:child_process";

function run(command, args) {
  return execFileSync(command, args, { encoding: "utf8" }).trim();
}

function fail(message) {
  console.error(`Production release stopped: ${message}`);
  process.exit(1);
}

const branch = run("git", ["branch", "--show-current"]);
const sha = run("git", ["rev-parse", "HEAD"]);
if (branch !== "main") fail(`checked out branch is ${branch || "detached"}, expected main`);
if (
  run("git", ["status", "--porcelain", "--untracked-files=all"]) ||
  run("git", ["diff", "--cached", "--name-only"])
)
  fail("tracked working tree has local changes");

const mainSha = run("git", ["ls-remote", "origin", "refs/heads/main"]).split("\t")[0];
if (!mainSha || mainSha !== sha)
  fail(`local SHA ${sha} does not match origin/main (${mainSha || "unavailable"})`);

const repository = run("gh", ["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]);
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
if (!successfulRun)
  fail(`CI / web has not succeeded for exact commit ${sha}`);

console.log(`CI passed for ${sha}; creating the Production deployment.`);
const deployment = run("vercel", ["deploy", "--prod", "--yes"]);
console.log(`Production deployment: ${deployment}`);
