import { describe, expect, test } from 'bun:test'
import { getFilenameWithoutExtension, getSpellNamesFromFiles } from './findModifiedSpells'

describe(getFilenameWithoutExtension.name, () => {
  test('gets filename without extension from a full path', () => {
    const fullPath = '/path/to/file.sol'
    const result = getFilenameWithoutExtension(fullPath)
    expect(result).toBe('file')
  })
})

describe(getSpellNamesFromFiles.name, () => {
  test('picks spells and ignores tests and files outside of proposals', () => {
    const result = getSpellNamesFromFiles([
      'src/proposals/20261203/SparkEthereum_20261203.sol',
      'src/proposals/20261203/SparkBase_20261203.sol',
      'src/proposals/20261203/Spell_20261203.t.sol',
      'archive/20261119/SparkEthereum_20261119.sol',
      'src/test-harness/SpellRunner.sol',
      'foundry.toml',
    ])
    expect(result).toEqual(['SparkEthereum_20261203', 'SparkBase_20261203'])
  })

  test('treats a setup file as a change to its spell', () => {
    expect(getSpellNamesFromFiles(['src/proposals/20261203/SparkEthereum_20261203.setup.sol'])).toEqual([
      'SparkEthereum_20261203',
    ])
  })

  test('does not duplicate a spell changed together with its setup', () => {
    const result = getSpellNamesFromFiles([
      'src/proposals/20261203/SparkEthereum_20261203.sol',
      'src/proposals/20261203/SparkEthereum_20261203.setup.sol',
    ])
    expect(result).toEqual(['SparkEthereum_20261203'])
  })
})
