import { listAgentMarket, listAgentCapacity, unwrap } from '../../agentMarket/api'

export async function listSupermarket() {
  const data = unwrap(await listAgentMarket())
  return Array.isArray(data) ? data : []
}

export async function listCapacity() {
  const data = unwrap(await listAgentCapacity())
  return Array.isArray(data) ? data : []
}
