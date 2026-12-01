import assert from 'node:assert'
import { executeForeignDomainSpell, executeMainnetSpell } from '@sparkdotfi/common-contracts/spell'
import { TenderlyTestnetFactory, TestnetCreateResult, getRandomChainId } from '@sparkdotfi/common-testnets'
import { HttpClient } from '@sparkdotfi/common-universal/http-client'
import { Logger } from '@sparkdotfi/common-universal/logger'
import { Config, MainnetNetworkConfig } from './config'
import { deployContract } from './periphery/forge'
import { buildAppUrl } from './periphery/spark-app'
import { executeMainnetSetup } from './spells/executeMainnetSetup'
import { SpellSetup, findSpellSetup } from './spells/findSpellSetup'
import { getChainIdFromSpellName } from './utils/getChainIdFromSpellName'

export interface ForkAndExecuteSpellReturn {
  spellName: string
  originChainId: number
  forkRpc: string
  forkChainId: number
  appUrl: string
  /** Set when the spell was executed after applying a setup contract. Relative to the spells repo root. */
  setupFilePath?: string
}

export async function forkAndExecuteSpell(spellName: string, config: Config): Promise<ForkAndExecuteSpellReturn> {
  const originChainId = getChainIdFromSpellName(spellName)
  const chainConfig = config.networks[originChainId]
  assert(chainConfig, `Chain not found for chainId: ${originChainId}`)

  const setup = await findSpellSetup(spellName, config.spellsRepoPath)
  assert(
    !setup || chainConfig.name === 'mainnet',
    `Setup contracts are supported only on mainnet, found ${setup?.filePath}`,
  )

  const tenderlyFactory = new TenderlyTestnetFactory(
    {
      account: config.tenderly.account,
      apiKey: config.tenderly.apiKey,
      project: config.tenderly.project,
    },
    new HttpClient({}, Logger.SILENT),
  )
  const forkChainId = getRandomChainId()
  const result = await tenderlyFactory.create({
    id: `spell-caster-${chainConfig.chain.id}`,
    origin: chainConfig.name,
    forkChainId,
  })
  assert(result.publicRpcUrl)

  const spellAddress = await deployContract({
    contractName: spellName,
    rpc: result.rpcUrl,
    from: config.deployer,
    cwd: config.spellsRepoPath,
  })

  if (chainConfig.name === 'mainnet') {
    if (setup) {
      await applyMainnetSetup(setup, result, chainConfig, config)
    }
    await executeMainnetSpell({
      client: result.client,
      sparkProxy: chainConfig.sparkProxy,
      pauseProxy: chainConfig.pauseProxy,
      spell: spellAddress,
    })
  } else {
    await executeForeignDomainSpell({
      client: result.client,
      executor: chainConfig.sparkSpellExecutor,
      account: config.deployer,
      spell: spellAddress,
    })
  }

  await result.cleanup()

  return {
    spellName,
    originChainId,
    forkRpc: result.publicRpcUrl,
    forkChainId,
    appUrl: buildAppUrl({ rpc: result.publicRpcUrl, originChainId }),
    setupFilePath: setup?.filePath,
  }
}

async function applyMainnetSetup(
  setup: SpellSetup,
  testnet: TestnetCreateResult,
  chainConfig: MainnetNetworkConfig,
  config: Config,
): Promise<void> {
  const setupAddress = await deployContract({
    contractName: `${setup.filePath}:${setup.contractName}`,
    rpc: testnet.rpcUrl,
    from: config.deployer,
    cwd: config.spellsRepoPath,
  })

  try {
    await executeMainnetSetup({ client: testnet.client, pauseProxy: chainConfig.pauseProxy, setup: setupAddress })
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(
      `Setup ${setup.contractName} failed. If the state it prepares is already on chain, remove ${setup.filePath}. Reason: ${reason}`,
    )
  }
}
