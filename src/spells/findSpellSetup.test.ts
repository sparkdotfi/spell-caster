import { afterAll, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import * as path from 'node:path'
import { findSpellSetup } from './findSpellSetup'

describe(findSpellSetup.name, () => {
  const repoPath = mkdtempSync(path.join(tmpdir(), 'spell-caster-'))
  const proposalDir = path.join(repoPath, 'src/proposals/20261203')
  mkdirSync(proposalDir, { recursive: true })
  writeFileSync(path.join(proposalDir, 'SparkEthereum_20261203.sol'), '')
  writeFileSync(path.join(proposalDir, 'SparkEthereum_20261203.setup.sol'), '')
  writeFileSync(path.join(proposalDir, 'SparkBase_20261203.sol'), '')

  afterAll(() => rmSync(repoPath, { recursive: true }))

  test('finds setup file placed next to the spell', async () => {
    expect(await findSpellSetup('SparkEthereum_20261203', repoPath)).toEqual({
      contractName: 'SparkEthereum_20261203_Setup',
      filePath: 'src/proposals/20261203/SparkEthereum_20261203.setup.sol',
    })
  })

  test('returns undefined for spells without setup', async () => {
    expect(await findSpellSetup('SparkBase_20261203', repoPath)).toBeUndefined()
  })
})
