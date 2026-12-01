import { describe, expect, test } from 'bun:test'
import { ForkAndExecuteSpellReturn } from '../../forkAndExecuteSpell'
import { prepareGithubComment } from './prepareGithubComment'

describe(prepareGithubComment.name, () => {
  const args = {
    sha: 'abc123',
    repoUrl: 'https://github.com/org/spells',
    now: new Date('2026-12-01T10:00:00.000Z'),
  }
  const spell: ForkAndExecuteSpellReturn = {
    spellName: 'SparkBase_20261203',
    originChainId: 8453,
    forkRpc: 'https://fork1.example.com',
    forkChainId: 1001,
    appUrl: 'https://app1.example.com',
  }

  test('lists forks of executed spells', () => {
    expect(prepareGithubComment({ ...args, results: [spell] })).toBe(
      [
        '## Spell Caster',
        'Inspect the impact of spell execution on forked networks:',
        [
          '| Spell              | App URL                            | RPC URL                             |',
          '| ------------------ | ---------------------------------- | ----------------------------------- |',
          '| SparkBase_20261203 | [🎇 App](https://app1.example.com) | [🌎 RPC](https://fork1.example.com) |',
        ].join('\n'),
        '<sub>Deployed from abc123 on 2026-12-01T10:00:00.000Z</sub>',
      ].join('\n\n'),
    )
  })

  test('flags spells executed with a setup contract', () => {
    const spellWithSetup: ForkAndExecuteSpellReturn = {
      ...spell,
      spellName: 'SparkEthereum_20261203',
      originChainId: 1,
      setupFilePath: 'src/proposals/20261203/SparkEthereum_20261203.setup.sol',
    }

    const comment = prepareGithubComment({ ...args, results: [spell, spellWithSetup] })

    expect(comment).toContain('| SparkEthereum_20261203 ⚠️ |')
    expect(comment).toContain('| SparkBase_20261203        |')
    expect(comment).toContain(
      '⚠️ SparkEthereum_20261203 was executed after applying [src/proposals/20261203/SparkEthereum_20261203.setup.sol](https://github.com/org/spells/blob/abc123/src/proposals/20261203/SparkEthereum_20261203.setup.sol), so its fork contains state that is not on chain yet.',
    )
  })
})
