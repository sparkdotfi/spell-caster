import assert from 'node:assert'
import core from '@actions/core'
import github from '@actions/github'
import { createCommentOrUpdate } from '@superactions/comment'
import { CreateOrUpdateReponse } from '@superactions/comment/dist/github/types'
import { buildActionDependencies } from '../buildDependencies'
import { ForkAndExecuteSpellReturn, forkAndExecuteSpell } from '../forkAndExecuteSpell'
import { prepareGithubComment } from '../periphery/reporter/prepareGithubComment'
import { prepareSlackNotification } from '../periphery/reporter/prepareSlackNotification'
import { findModifiedSpells } from '../spells/findModifiedSpells'
import { isSupportedByTenderly } from '../spells/isSupportedByTenderly'

async function main(): Promise<void> {
  const { reportSender, config, logger } = buildActionDependencies()

  const modifiedSpellNames = await findModifiedSpells(config.secrets.githubToken, logger)
  logger.info(`Modified spells: ${modifiedSpellNames.join(', ')}`)

  const supportedSpellNames = modifiedSpellNames.filter(isSupportedByTenderly)
  if (supportedSpellNames.length !== modifiedSpellNames.length) {
    const skippedSpellNames = modifiedSpellNames.filter((spellName) => !isSupportedByTenderly(spellName))
    logger.warn(`Skipping spells on chains not supported by Tenderly: ${skippedSpellNames.join(', ')}`)
  }

  if (supportedSpellNames.length === 0) {
    return
  }

  const forkResults = await Promise.all(supportedSpellNames.map((spellName) => forkAndExecuteSpell(spellName, config)))

  const { status } = await postGithubComment(forkResults, config.secrets.githubToken)

  logger.info(`Results: ${JSON.stringify(forkResults)}`)

  if (status === 'updated') {
    return
  }

  const report = prepareSlackNotification(forkResults, github.context)

  if (report) {
    await reportSender.send([report])
  }
}

await main().catch((error) => {
  core.setFailed(error)
})

const uniqueAppId = 'spark-spells-action'
async function postGithubComment(
  results: ForkAndExecuteSpellReturn[],
  githubToken: string,
): Promise<CreateOrUpdateReponse> {
  const { serverUrl, repo } = github.context
  const message = prepareGithubComment({
    results,
    sha: getPrSha(),
    repoUrl: `${serverUrl}/${repo.owner}/${repo.repo}`,
    now: new Date(),
  })
  return await createCommentOrUpdate({
    githubToken,
    message,
    uniqueAppId: uniqueAppId,
  })
}

function getPrSha(): string {
  const context = github.context

  assert(context.eventName === 'pull_request', 'This action can only be run on pull requests')

  return context.payload.pull_request!.head.sha
}
