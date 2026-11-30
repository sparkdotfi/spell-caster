import { TestnetClient } from '@sparkdotfi/common-testnets'
import { CheckedAddress } from '@sparkdotfi/common-universal'
import { encodeFunctionData, parseAbi, parseEther } from 'viem'

const pauseProxyAbi = parseAbi([
  'function owner() view returns (address)',
  'function exec(address usr, bytes fax) returns (bytes out)',
])
const setupAbi = parseAbi(['function execute()'])

interface ExecuteMainnetSetupArgs {
  client: TestnetClient
  pauseProxy: CheckedAddress
  setup: CheckedAddress
}

// Runs the setup the same way Sky Core spells run on mainnet: as a delegatecall from the pause proxy.
// `exec` can be called only by the proxy's owner (DSPause), so we impersonate it.
//
// Note: this relies on testnet cheats (impersonation, setBalance) and is only valid against a fork.
export async function executeMainnetSetup({ client, pauseProxy, setup }: ExecuteMainnetSetupArgs): Promise<void> {
  const owner = await client.readContract({ address: pauseProxy, abi: pauseProxyAbi, functionName: 'owner' })
  await client.setBalance(owner, parseEther('1'))

  await client.assertWriteContract({
    address: pauseProxy,
    abi: pauseProxyAbi,
    functionName: 'exec',
    args: [setup, encodeFunctionData({ abi: setupAbi, functionName: 'execute' })],
    account: owner,
  })
}
