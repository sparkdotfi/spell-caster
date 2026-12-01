import * as path from 'node:path'
import * as github from '@actions/github'
import { Logger } from '@sparkdotfi/common-universal/logger'
import { SETUP_FILE_SUFFIX } from './findSpellSetup'

export async function findModifiedSpells(githubToken: string, logger: Logger): Promise<string[]> {
  const octokit = github.getOctokit(githubToken)
  const context = github.context

  if (context.eventName !== 'pull_request') {
    logger.warn('Not a pull request')
    return []
  }

  const { data: files } = await octokit.rest.pulls.listFiles({
    owner: context.repo.owner,
    repo: context.repo.repo,
    pull_number: context.issue.number,
  })

  const changedFiles = files.filter((file) => ['added', 'renamed', 'modified'].includes(file.status))

  return getSpellNamesFromFiles(changedFiles.map((file) => file.filename))
}

/**
 * A change to a spell's setup file (ex. SparkEthereum_20240627.setup.sol) counts as a change to the spell itself.
 */
export function getSpellNamesFromFiles(filenames: string[]): string[] {
  const spellNames = filenames
    .filter(
      (filename) => filename.endsWith('.sol') && !filename.includes('.t.sol') && filename.includes('src/proposals'),
    )
    .map((filename) =>
      filename.endsWith(SETUP_FILE_SUFFIX)
        ? path.basename(filename, SETUP_FILE_SUFFIX)
        : getFilenameWithoutExtension(filename),
    )

  return [...new Set(spellNames)]
}

export function getFilenameWithoutExtension(fullPath: string): string {
  const parsedPath = path.parse(fullPath)
  return parsedPath.name
}
