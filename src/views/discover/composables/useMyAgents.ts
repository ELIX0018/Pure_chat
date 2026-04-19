import { ref, computed } from "vue"
import { localStg } from "@/utils/storage"

export interface AgentMeta {
  title: string
  description: string
  tags: string[]
  avatar: string
  systemRole: string
  recQuestion?: string[]
}

export interface MyAgent {
  identifier: string
  meta: AgentMeta
  createdAt: number
  updatedAt: number
}

const STORAGE_KEY = "myAgents"

function generateIdentifier(): string {
  return `my-agent-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

function loadFromStorage(): MyAgent[] {
  const data = localStg.get<MyAgent[]>(STORAGE_KEY)
  return data || []
}

function saveToStorage(agents: MyAgent[]): void {
  localStg.set(STORAGE_KEY, agents)
}

const myAgentsSingleton = ref<MyAgent[]>(loadFromStorage())

export function useMyAgents() {
  const myAgents = myAgentsSingleton

  const allAgents = computed(() => myAgents.value)

  const addAgent = (agent: Omit<MyAgent, "identifier" | "createdAt" | "updatedAt">): MyAgent => {
    const newAgent: MyAgent = {
      identifier: generateIdentifier(),
      meta: {
        ...agent.meta,
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }

    myAgents.value.unshift(newAgent)
    saveToStorage(myAgents.value)
    return newAgent
  }

  const updateAgent = (identifier: string, updates: Partial<MyAgent>): MyAgent | null => {
    const index = myAgents.value.findIndex((a) => a.identifier === identifier)
    if (index === -1) return null

    myAgents.value[index] = {
      ...myAgents.value[index],
      ...updates,
      updatedAt: Date.now(),
    }
    saveToStorage(myAgents.value)
    return myAgents.value[index]
  }

  const deleteAgent = (identifier: string): boolean => {
    const index = myAgents.value.findIndex((a) => a.identifier === identifier)
    if (index === -1) return false

    myAgents.value.splice(index, 1)
    saveToStorage(myAgents.value)
    return true
  }

  const getAgent = (identifier: string): MyAgent | undefined => {
    return myAgents.value.find((a) => a.identifier === identifier)
  }

  const refresh = (): void => {
    myAgents.value = loadFromStorage()
  }

  return {
    myAgents,
    allAgents,
    addAgent,
    updateAgent,
    deleteAgent,
    getAgent,
    refresh,
  }
}
