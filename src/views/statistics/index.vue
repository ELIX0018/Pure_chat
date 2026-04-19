<template>
  <div class="statistics-container">
    <header class="statistics-header">
      <h1 class="header-title">数据统计</h1>
      <div class="header-spacer"></div>
    </header>

    <ElScrollbar class="statistics-scrollbar">
      <div class="statistics-content">
        <div class="statistics-summary">
          <div class="summary-card">
            <div class="summary-icon model-icon">
              <ElIcon><BarChart3 /></ElIcon>
            </div>
            <div class="summary-info">
              <div class="summary-value">{{ modelUsageStats.totalModels }}</div>
              <div class="summary-label">使用模型数</div>
            </div>
          </div>
          <div class="summary-card">
            <div class="summary-icon chat-icon">
              <ElIcon><MessageSquareMore /></ElIcon>
            </div>
            <div class="summary-info">
              <div class="summary-value">{{ weeklyStats.totalChats }}</div>
              <div class="summary-label">本周对话数</div>
            </div>
          </div>
          <div class="summary-card">
            <div class="summary-icon agent-icon">
              <ElIcon><Bot /></ElIcon>
            </div>
            <div class="summary-info">
              <div class="summary-value">{{ agentUsageStats.totalAgents }}</div>
              <div class="summary-label">使用助手数</div>
            </div>
          </div>
          <div class="summary-card">
            <div class="summary-icon token-icon">
              <ElIcon><Zap /></ElIcon>
            </div>
            <div class="summary-info">
              <div class="summary-value">{{ formatNumber(tokenStats.totalTokens) }}</div>
              <div class="summary-label">消耗Token数</div>
            </div>
          </div>
        </div>

        <div class="statistics-grid">
          <div class="chart-card">
            <div class="chart-header">
              <h3 class="chart-title">模型使用分布</h3>
              <span class="chart-subtitle">各模型聊天次数统计</span>
            </div>
            <div class="chart-container">
              <VChart v-if="modelChartOption" :option="modelChartOption" : autoresize="true" />
              <div v-else class="chart-empty">
                <ElIcon :size="48"><BarChart3 /></ElIcon>
                <p>暂无数据</p>
              </div>
            </div>
          </div>

          <div class="chart-card">
            <div class="chart-header">
              <h3 class="chart-title">近一周对话趋势</h3>
              <span class="chart-subtitle">每日对话数量统计</span>
            </div>
            <div class="chart-container">
              <VChart v-if="weeklyChartOption" :option="weeklyChartOption" : autoresize="true" />
              <div v-else class="chart-empty">
                <ElIcon :size="48"><LineChart /></ElIcon>
                <p>暂无数据</p>
              </div>
            </div>
          </div>

          <div class="chart-card wide">
            <div class="chart-header">
              <h3 class="chart-title">助手模板使用统计</h3>
              <span class="chart-subtitle">按标签分类的聊天次数</span>
            </div>
            <div class="chart-container">
              <VChart v-if="agentChartOption" :option="agentChartOption" : autoresize="true" />
              <div v-else class="chart-empty">
                <ElIcon :size="48"><Bot /></ElIcon>
                <p>暂无数据</p>
              </div>
            </div>
          </div>

          <div class="chart-card wide">
            <div class="chart-header">
              <h3 class="chart-title">Token消耗趋势</h3>
              <span class="chart-subtitle">近一周Token消耗统计</span>
            </div>
            <div class="chart-container">
              <VChart v-if="tokenChartOption" :option="tokenChartOption" : autoresize="true" />
              <div v-else class="chart-empty">
                <ElIcon :size="48"><Zap /></ElIcon>
                <p>暂无数据</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ElScrollbar>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue"
import { storeToRefs } from "pinia"
import { BarChart3, Bot, LineChart, MessageSquareMore, Zap } from "lucide-vue-next"
import * as echarts from "echarts"
import VChart from "vue-echarts"
import { useStatisticsStore } from "@/stores/modules/statistics"
import { useThemeStore } from "@/stores"

const statisticsStore = useStatisticsStore()
const themeStore = useThemeStore()

const { modelUsageStats, weeklyStats, agentUsageStats, tokenStats, loadStatistics, isLoading } =
  storeToRefs(statisticsStore)

const modelChartOption = ref<echarts.EChartsOption | null>(null)
const weeklyChartOption = ref<echarts.EChartsOption | null>(null)
const agentChartOption = ref<echarts.EChartsOption | null>(null)
const tokenChartOption = ref<echarts.EChartsOption | null>(null)

const isDarkTheme = computed(() => themeStore.theme === "dark")

const textColor = computed(() => (isDarkTheme.value ? "#c0c4cc" : "#606266"))
const axisLineColor = computed(() => (isDarkTheme.value ? "#414243" : "#e4e7ed"))
const splitLineColor = computed(() => (isDarkTheme.value ? "#303133" : "#f5f7fa"))

const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M"
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K"
  }
  return num.toString()
}

const getModelChartOption = computed(() => {
  const data = modelUsageStats.value.modelList
  if (!data || data.length === 0) return null

  const colors = ["#409eff", "#67c23a", "#e6a23c", "#f56c6c", "#909399", "#00d4ff", "#722ed1"]

  return {
    tooltip: {
      trigger: "item",
      formatter: "{b}: {c}次 ({d}%)",
      backgroundColor: isDarkTheme.value ? "#1e1e1e" : "#fff",
      borderColor: isDarkTheme.value ? "#303133" : "#e4e7ed",
      textStyle: {
        color: textColor.value,
      },
    },
    legend: {
      orient: "vertical",
      right: "5%",
      top: "center",
      textStyle: {
        color: textColor.value,
      },
    },
    series: [
      {
        type: "pie",
        radius: ["40%", "70%"],
        center: ["35%", "50%"],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: isDarkTheme.value ? "#1e1e1e" : "#fff",
          borderWidth: 2,
        },
        label: {
          show: false,
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: "bold",
            color: textColor.value,
          },
        },
        labelLine: {
          show: false,
        },
        data: data.map((item, index) => ({
          value: item.count,
          name: item.model,
          itemStyle: {
            color: colors[index % colors.length],
          },
        })),
      },
    ],
  } as echarts.EChartsOption
})

const getWeeklyChartOption = computed(() => {
  const data = weeklyStats.value.dailyData
  if (!data || data.length === 0) return null

  return {
    tooltip: {
      trigger: "axis",
      backgroundColor: isDarkTheme.value ? "#1e1e1e" : "#fff",
      borderColor: isDarkTheme.value ? "#303133" : "#e4e7ed",
      textStyle: {
        color: textColor.value,
      },
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      top: "10%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: data.map((item) => item.date),
      axisLine: {
        lineStyle: {
          color: axisLineColor.value,
        },
      },
      axisLabel: {
        color: textColor.value,
      },
    },
    yAxis: {
      type: "value",
      axisLine: {
        lineStyle: {
          color: axisLineColor.value,
        },
      },
      axisLabel: {
        color: textColor.value,
      },
      splitLine: {
        lineStyle: {
          color: splitLineColor.value,
        },
      },
    },
    series: [
      {
        type: "line",
        smooth: true,
        symbol: "circle",
        symbolSize: 8,
        lineStyle: {
          color: "#409eff",
          width: 3,
        },
        itemStyle: {
          color: "#409eff",
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "rgba(64, 158, 255, 0.3)" },
            { offset: 1, color: "rgba(64, 158, 255, 0.05)" },
          ]),
        },
        data: data.map((item) => item.count),
      },
    ],
  } as echarts.EChartsOption
})

const getAgentChartOption = computed(() => {
  const data = agentUsageStats.value.agentList
  if (!data || data.length === 0) return null

  const sortedData = [...data].sort((a, b) => b.count - a.count)
  const colors = ["#67c23a", "#409eff", "#e6a23c", "#f56c6c", "#722ed1", "#00d4ff", "#909399"]

  return {
    tooltip: {
      trigger: "axis",
      axisPointer: {
        type: "shadow",
      },
      backgroundColor: isDarkTheme.value ? "#1e1e1e" : "#fff",
      borderColor: isDarkTheme.value ? "#303133" : "#e4e7ed",
      textStyle: {
        color: textColor.value,
      },
      formatter: (params: any) => {
        const item = params[0]
        const agent = sortedData[item.dataIndex]
        return `<div>${agent.agent}<br/>标签: ${agent.tags.join(", ")}<br/>聊天次数: ${item.value}</div>`
      },
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      top: "5%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      data: sortedData.map((item) => item.agent),
      axisLine: {
        lineStyle: {
          color: axisLineColor.value,
        },
      },
      axisLabel: {
        color: textColor.value,
        rotate: 30,
        interval: 0,
      },
    },
    yAxis: {
      type: "value",
      axisLine: {
        lineStyle: {
          color: axisLineColor.value,
        },
      },
      axisLabel: {
        color: textColor.value,
      },
      splitLine: {
        lineStyle: {
          color: splitLineColor.value,
        },
      },
    },
    series: [
      {
        type: "bar",
        barWidth: "50%",
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: (params: any) => colors[params.dataIndex % colors.length],
        },
        data: sortedData.map((item) => item.count),
      },
    ],
  } as echarts.EChartsOption
})

const getTokenChartOption = computed(() => {
  const data = tokenStats.value.dailyData
  if (!data || data.length === 0) return null

  return {
    tooltip: {
      trigger: "axis",
      backgroundColor: isDarkTheme.value ? "#1e1e1e" : "#fff",
      borderColor: isDarkTheme.value ? "#303133" : "#e4e7ed",
      textStyle: {
        color: textColor.value,
      },
      formatter: (params: any) => {
        const item = params[0]
        return `<div>${item.name}<br/>Token消耗: ${formatNumber(item.value)}</div>`
      },
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      top: "10%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: data.map((item) => item.date),
      axisLine: {
        lineStyle: {
          color: axisLineColor.value,
        },
      },
      axisLabel: {
        color: textColor.value,
      },
    },
    yAxis: {
      type: "value",
      axisLine: {
        lineStyle: {
          color: axisLineColor.value,
        },
      },
      axisLabel: {
        color: textColor.value,
        formatter: (value: number) => formatNumber(value),
      },
      splitLine: {
        lineStyle: {
          color: splitLineColor.value,
        },
      },
    },
    series: [
      {
        type: "line",
        smooth: true,
        symbol: "circle",
        symbolSize: 8,
        lineStyle: {
          color: "#67c23a",
          width: 3,
        },
        itemStyle: {
          color: "#67c23a",
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "rgba(103, 194, 58, 0.3)" },
            { offset: 1, color: "rgba(103, 194, 58, 0.05)" },
          ]),
        },
        data: data.map((item) => item.tokens),
      },
    ],
  } as echarts.EChartsOption
})

watch(
  [isDarkTheme, modelUsageStats, weeklyStats, agentUsageStats, tokenStats],
  () => {
    modelChartOption.value = getModelChartOption.value
    weeklyChartOption.value = getWeeklyChartOption.value
    agentChartOption.value = getAgentChartOption.value
    tokenChartOption.value = getTokenChartOption.value
  },
  { deep: true, immediate: true }
)

onMounted(() => {
  loadStatistics.value()
})

defineOptions({
  name: "Statistics",
})
</script>

<style lang="scss" scoped>
.statistics-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--color-body-bg);
}

.statistics-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0 16px;
  height: 60px;
  min-height: 60px;
  border-bottom: 1px solid var(--color-border-default);
  background: var(--color-body-bg);
}

.header-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0;
}

.header-spacer {
  width: 64px;
}

.statistics-scrollbar {
  flex: 1;
  overflow: hidden;
}

.statistics-content {
  width: 100%;
  padding: 16px;
  box-sizing: border-box;
}

.statistics-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--color-bg-elevated);
  border-radius: 8px;
  border: 1px solid var(--color-border-default);
  transition: all 0.3s ease;

  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
}

.summary-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;

  .el-icon {
    font-size: 24px;
    color: #fff;
  }
}

.model-icon {
  background: linear-gradient(135deg, #409eff 0%, #79bbff 100%);
}

.chat-icon {
  background: linear-gradient(135deg, #67c23a 0%, #95d475 100%);
}

.agent-icon {
  background: linear-gradient(135deg, #e6a23c 0%, #f0c78a 100%);
}

.token-icon {
  background: linear-gradient(135deg, #f56c6c 0%, #f9a7a7 100%);
}

.summary-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--color-text);
}

.summary-label {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.statistics-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
}

.chart-card {
  background: var(--color-bg-elevated);
  border-radius: 8px;
  border: 1px solid var(--color-border-default);
  overflow: hidden;

  &.wide {
    grid-column: span 2;

    @media (max-width: 1024px) {
      grid-column: span 1;
    }
  }
}

.chart-header {
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border-default);
}

.chart-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 4px 0;
}

.chart-subtitle {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.chart-container {
  height: 320px;
  padding: 16px;
  box-sizing: border-box;
}

.chart-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--color-text-secondary);

  p {
    margin-top: 12px;
    font-size: 14px;
  }
}
</style>
