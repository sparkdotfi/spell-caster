import { markdownTable } from 'markdown-table'
import { ForkAndExecuteSpellReturn } from '../../forkAndExecuteSpell'

interface PrepareGithubCommentArgs {
  results: ForkAndExecuteSpellReturn[]
  sha: string
  repoUrl: string
  now: Date
}

export function prepareGithubComment({ results, sha, repoUrl, now }: PrepareGithubCommentArgs): string {
  const table = [
    ['Spell', 'App URL', 'RPC URL'],
    ...results.map((result) => [
      result.setupFilePath ? `${result.spellName} ⚠️` : result.spellName,
      `[🎇 App](${result.appUrl})`,
      `[🌎 RPC](${result.forkRpc})`,
    ]),
  ]
  const setupNotes = results.flatMap((result) =>
    result.setupFilePath
      ? [
          `⚠️ ${result.spellName} was executed after applying [${result.setupFilePath}](${repoUrl}/blob/${sha}/${result.setupFilePath}), so its fork contains state that is not on chain yet.`,
        ]
      : [],
  )

  return [
    '## Spell Caster',
    'Inspect the impact of spell execution on forked networks:',
    markdownTable(table),
    ...setupNotes,
    `<sub>Deployed from ${sha} on ${now.toISOString()}</sub>`,
  ].join('\n\n')
}
