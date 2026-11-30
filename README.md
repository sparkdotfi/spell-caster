# Spell Caster 🪄

Execute a [Spark spell](https://github.com/marsfoundation/spark-spells) on a forked network with a shareable links.

Spell Caster can be run as CLI (for local testing) or configured as GitHub Action.

## Running as CLI

```bash
bun install # only first time
# fill out .env based on .env.example

# bun src/bin/cli.ts --root <spark-spells-root-path> <spell-name>
bun src/bin/cli.ts --root ../spark-spell SparkEthereum_20240627
```

## Running as Github Action

Presents results as GitHub PR comment.
Optionally sends slack message when `SLACK_WEBHOOK_URL` provided.

```yml
      - name: Spell Caster
        uses: marsfoundation/spell-caster@action
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          TENDERLY_API_KEY: ${{ secrets.TENDERLY_ACCESS_KEY }}
          TENDERLY_PROJECT: ${{ secrets.TENDERLY_PROJECT }}
          TENDERLY_ACCOUNT: ${{ secrets.TENDERLY_USER }}
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
```

## Setup contracts

A mainnet spell can depend on state that is not on chain yet, for example actions that a Sky Core spell performs
before it runs the Spark payload. Forge tests usually simulate such state with pranks. To let Spell Caster do the same,
put a setup contract next to the spell:

```solidity
// src/proposals/20240627/SparkEthereum_20240627.setup.sol
contract SparkEthereum_20240627_Setup {
    function execute() external {
        // Runs as a delegatecall from the Sky pause proxy, the same way a Sky Core spell does.
    }
}
```

Spell Caster deploys the setup contract and executes it through the pause proxy before it executes the spell. The PR
comment and the Slack message mark spells that were executed this way.

- The file must be named `<SpellName>.setup.sol` and contain a contract named `<SpellName>_Setup` with `execute()`.
- Setup contracts are supported only on mainnet.
- Remove the setup file when the state it prepares lands on chain.

## Developing

```sh
bun fix # to run linter, tests and typecheck
```

### Bun support

GitHub Runners don't support bun as runner environment so we use bun for testing and bundling but not as runtime dependency.

### GH Action

New release of github action (pushed to `action`) branch is done after each commit to `main` branch.