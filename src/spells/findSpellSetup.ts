import assert from 'node:assert'
import { glob } from 'glob'

export const SETUP_FILE_SUFFIX = '.setup.sol'

export interface SpellSetup {
  contractName: string
  /** Relative to the spells repo root. */
  filePath: string
}

/**
 * A spell can ship with a setup contract that prepares fork state the spell depends on but which is not on chain yet
 * (ex. actions of a Sky Core spell executed before the Spark payload).
 *
 * Convention: `SparkEthereum_20240627.setup.sol` next to the spell, containing `SparkEthereum_20240627_Setup`.
 */
export async function findSpellSetup(spellName: string, spellsRepoPath: string): Promise<SpellSetup | undefined> {
  const matches = await glob(`src/proposals/**/${spellName}${SETUP_FILE_SUFFIX}`, { cwd: spellsRepoPath, posix: true })
  assert(matches.length <= 1, `Found multiple setup files for ${spellName}: ${matches.join(', ')}`)

  const filePath = matches[0]
  if (!filePath) {
    return undefined
  }

  return { contractName: `${spellName}_Setup`, filePath }
}
