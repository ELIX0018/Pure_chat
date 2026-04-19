import { defineStore } from "pinia"

import { SetupStoreId } from "@/stores/enum"
import { useChatStore } from "@/stores/modules/chat"
import { useRobotStore } from "@/stores/modules/robot"
import { MessageModel, SessionModel } from "@pure/database/models"
import { marketJson } from "@/config/market"

import type { DB_Message, DB_Session } from "@pure/database/schemas"

interface ModelUsageItem {
  model: string
  count: number
}

interface ModelUsageStats {
  totalModels: number
  totalChats: number
  modelList: ModelUsageItem[]
}

interface WeeklyDataItem {
  date: string
  count: number
}

interface WeeklyStats {
  totalChats: number
  dailyData: WeeklyDataItem[]
}

interface AgentUsageItem {
  agent: string
  count: number
  tags: string[]
}

interface AgentUsageStats {
  totalAgents: number
  totalChats: number
  agentList: AgentUsageItem[]
}

interface TokenDailyItem {
  date: string
  tokens: number
}

interface TokenStats {
  totalTokens: number
  dailyData: TokenDailyItem[]
}

interface StatisticsState {
  isLoading: boolean
  modelUsageStats: ModelUsageStats
  weeklyStats: WeeklyStats
  agentUsageStats: AgentUsageStats
  tokenStats: TokenStats
}

const defaultModelUsageStats: ModelUsageStats = {
  totalModels: 0,
  totalChats: 0,
  modelList: [],
}

const defaultWeeklyStats: WeeklyStats = {
  totalChats: 0,
  dailyData: [],
}

const defaultAgentUsageStats: AgentUsageStats = {
  totalAgents: 0,
  totalChats: 0,
  agentList: [],
}

const defaultTokenStats: TokenStats = {
  totalTokens: 0,
  dailyData: [],
}

export const useStatisticsStore = defineStore(SetupStoreId.Statistics, {
  state: (): StatisticsState => ({
    isLoading: false,
    modelUsageStats: { ...defaultModelUsageStats },
    weeklyStats: { ...defaultWeeklyStats },
    agentUsageStats: { ...defaultAgentUsageStats },
    tokenStats: { ...defaultTokenStats },
  }),

  getters: {},

  actions: {
    async loadStatistics() {
      if (this.isLoading) return

      this.isLoading = true

      try {
        const [sessions, messages] = await Promise.all([this.loadSessions(), this.loadMessages()])

        this.calculateModelUsage(messages)
        this.calculateWeeklyStats(messages)
        this.calculateAgentUsage(sessions, messages)
        this.calculateTokenStats(messages)
      } catch (error) {
        console.error("Failed to load statistics:", error)
      } finally {
        this.isLoading = false
      }
    },

    async loadSessions(): Promise<DB_Session[]> {
      try {
        return await SessionModel.query()
      } catch (error) {
        console.error("Failed to load sessions:", error)
        return []
      }
    },

    async loadMessages(): Promise<DB_Message[]> {
      try {
        return await MessageModel.query()
      } catch (error) {
        console.error("Failed to load messages:", error)
        return []
      }
    },

    calculateModelUsage(messages: DB_Message[]) {
      const modelMap = new Map<string, number>()
      const userMessages = messages.filter((msg) => msg.flow === "out" && !msg.isRevoked && !msg.isDeleted)

      userMessages.forEach((msg) => {
        const model = this.extractModelFromMessage(msg)
        if (model) {
          modelMap.set(model, (modelMap.get(model) || 0) + 1)
        }
      })

      const modelList: ModelUsageItem[] = Array.from(modelMap.entries())
        .map(([model, count]) => ({ model, count }))
        .sort((a, b) => b.count - a.count)

      this.modelUsageStats = {
        totalModels: modelList.length,
        totalChats: userMessages.length,
        modelList,
      }
    },

    extractModelFromMessage(_msg: DB_Message): string | null {
      const robotStore = useRobotStore()
      const chatStore = useChatStore()

      if (chatStore.isAssistant) {
        return robotStore.model?.id || robotStore.modelConfig?.model || null
      }

      return null
    },

    calculateWeeklyStats(messages: DB_Message[]) {
      const dailyMap = new Map<string, number>()
      const today = new Date()

      for (let i = 6; i >= 0; i--) {
        const date = new Date(today)
        date.setDate(date.getDate() - i)
        const dateKey = this.formatDate(date)
        dailyMap.set(dateKey, 0)
      }

      const userMessages = messages.filter((msg) => msg.flow === "out" && !msg.isRevoked && !msg.isDeleted && msg.time)

      userMessages.forEach((msg) => {
        const msgDate = new Date(msg.time * 1000)
        const dateKey = this.formatDate(msgDate)

        if (dailyMap.has(dateKey)) {
          dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + 1)
        }
      })

      const dailyData: WeeklyDataItem[] = Array.from(dailyMap.entries())
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date))

      this.weeklyStats = {
        totalChats: dailyData.reduce((sum, item) => sum + item.count, 0),
        dailyData,
      }
    },

    formatDate(date: Date): string {
      const month = (date.getMonth() + 1).toString().padStart(2, "0")
      const day = date.getDate().toString().padStart(2, "0")
      return `${month}-${day}`
    },

    calculateAgentUsage(_sessions: DB_Session[], messages: DB_Message[]) {
      const agentMap = new Map<string, { count: number; tags: string[] }>()
      const agents = marketJson.agents || []

      const agentIdentifierMap = new Map<string, { title: string; tags: string[] }>()
      agents.forEach((agent) => {
        agentIdentifierMap.set(agent.identifier, {
          title: agent.meta.title,
          tags: agent.meta.tags || [],
        })
      })

      const userMessages = messages.filter((msg) => msg.flow === "out" && !msg.isRevoked && !msg.isDeleted)

      userMessages.forEach((msg) => {
        const agentInfo = this.extractAgentFromMessage(msg, agentIdentifierMap)
        if (agentInfo) {
          const existing = agentMap.get(agentInfo.title)
          if (existing) {
            existing.count += 1
          } else {
            agentMap.set(agentInfo.title, {
              count: 1,
              tags: agentInfo.tags,
            })
          }
        }
      })

      const agentList: AgentUsageItem[] = Array.from(agentMap.entries())
        .map(([agent, { count, tags }]) => ({ agent, count, tags }))
        .sort((a, b) => b.count - a.count)

      this.agentUsageStats = {
        totalAgents: agentList.length,
        totalChats: userMessages.length,
        agentList,
      }
    },

    extractAgentFromMessage(
      msg: DB_Message,
      agentMap: Map<string, { title: string; tags: string[] }>
    ): { title: string; tags: string[] } | null {
      const conversationID = msg.conversationID
      if (!conversationID) return null

      const toAccount = conversationID.replace("C2C", "")
      const agentInfo = agentMap.get(toAccount)

      if (agentInfo) {
        return agentInfo
      }

      if (toAccount && toAccount.length > 0) {
        return {
          title: toAccount,
          tags: ["自定义助手"],
        }
      }

      return null
    },

    calculateTokenStats(messages: DB_Message[]) {
      const dailyMap = new Map<string, number>()
      const today = new Date()

      for (let i = 6; i >= 0; i--) {
        const date = new Date(today)
        date.setDate(date.getDate() - i)
        const dateKey = this.formatDate(date)
        dailyMap.set(dateKey, 0)
      }

      const aiMessages = messages.filter((msg) => msg.flow === "in" && !msg.isRevoked && !msg.isDeleted)

      let totalTokens = 0
      aiMessages.forEach((msg) => {
        const tokens = this.estimateTokensFromMessage(msg)
        totalTokens += tokens

        const msgDate = new Date(msg.time * 1000)
        const dateKey = this.formatDate(msgDate)

        if (dailyMap.has(dateKey)) {
          dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + tokens)
        }
      })

      const dailyData: TokenDailyItem[] = Array.from(dailyMap.entries())
        .map(([date, tokens]) => ({ date, tokens }))
        .sort((a, b) => a.date.localeCompare(b.date))

      this.tokenStats = {
        totalTokens,
        dailyData,
      }
    },

    estimateTokensFromMessage(msg: DB_Message): number {
      if (!msg.payload || !("text" in msg.payload)) {
        return 0
      }

      const text = msg.payload.text || ""
      const charCount = text.length

      return Math.ceil(charCount / 4)
    },
  },
})
