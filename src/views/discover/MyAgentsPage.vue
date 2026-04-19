<template>
  <div class="my-agents-page">
    <div class="my-agents-header">
      <div class="header-left">
        <h3 class="page-title">我的助手模板</h3>
        <span class="agent-count">{{ myAgents.length }} 个模板</span>
      </div>
      <ElButton type="primary" :icon="Plus" @click="handleCreate"> 创建新模板 </ElButton>
    </div>

    <div v-if="myAgents.length === 0" class="empty-state">
      <div class="empty-icon">📝</div>
      <h4 class="empty-title">还没有创建任何模板</h4>
      <p class="empty-description">创建属于你自己的助手模板，让 AI 更好地为你服务</p>
      <ElButton type="primary" :icon="Plus" @click="handleCreate"> 创建第一个模板 </ElButton>
    </div>

    <div v-else class="my-agents-list">
      <div v-for="agent in myAgents" :key="agent.identifier" class="my-agent-card">
        <article class="agent-card-content" @click="handleAgentClick(agent)">
          <header class="card-header">
            <h3 class="agent-title">{{ agent.meta.title }}</h3>
            <div class="agent-avatar">{{ agent.meta.avatar }}</div>
          </header>
          <p class="agent-description">{{ agent.meta.description }}</p>
          <div class="agent-tags">
            <span v-for="tag in agent.meta.tags" :key="tag" class="tag">
              {{ tag }}
            </span>
          </div>
          <div class="card-footer">
            <span class="update-time"> 更新于 {{ formatDate(agent.updatedAt) }} </span>
          </div>
        </article>
        <div class="card-actions">
          <ElTooltip content="编辑" placement="top">
            <ElButton type="primary" link :icon="Edit" @click.stop="handleEdit(agent)" />
          </ElTooltip>
          <ElTooltip content="删除" placement="top">
            <ElButton type="danger" link :icon="Delete" @click.stop="handleDelete(agent)" />
          </ElTooltip>
        </div>
      </div>
    </div>

    <AgentForm v-model:visible="formVisible" :editAgent="editAgent" @submit="handleFormSubmit" />

    <ElDialog v-model="deleteDialogVisible" title="确认删除" width="400px">
      <p class="delete-message">
        确定要删除助手模板 <strong>"{{ agentToDelete?.meta.title }}"</strong> 吗？
      </p>
      <p class="delete-tip">此操作无法撤销，删除后该模板将永久消失。</p>
      <template #footer>
        <ElButton @click="deleteDialogVisible = false">取消</ElButton>
        <ElButton type="danger" @click="confirmDelete">确认删除</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
import { Plus, Edit, Delete } from "lucide-vue-next"
import { ref } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import { useMyAgents, type MyAgent, type AgentMeta } from "./composables/useMyAgents"
import AgentForm from "./AgentForm.vue"
import emitter from "@/utils/mitt-bus"

defineOptions({
  name: "MyAgentsPage",
})

const { myAgents, addAgent, updateAgent, deleteAgent, getAgent } = useMyAgents()

const formVisible = ref(false)
const editAgent = ref<MyAgent | null>(null)
const deleteDialogVisible = ref(false)
const agentToDelete = ref<MyAgent | null>(null)

const handleCreate = () => {
  editAgent.value = null
  formVisible.value = true
}

const handleEdit = (agent: MyAgent) => {
  editAgent.value = { ...agent, meta: { ...agent.meta } }
  formVisible.value = true
}

const handleDelete = (agent: MyAgent) => {
  agentToDelete.value = agent
  deleteDialogVisible.value = true
}

const confirmDelete = () => {
  if (agentToDelete.value) {
    deleteAgent(agentToDelete.value.identifier)
    ElMessage.success("模板已删除")
  }
  deleteDialogVisible.value = false
  agentToDelete.value = null
}

const handleFormSubmit = (data: AgentMeta) => {
  if (editAgent.value) {
    updateAgent(editAgent.value.identifier, {
      meta: data,
    })
    ElMessage.success("模板已更新")
  } else {
    addAgent({ meta: data })
    ElMessage.success("模板已创建")
  }
  editAgent.value = null
}

const handleAgentClick = (agent: MyAgent) => {
  emitter.emit("openAgentCard", agent)
}

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) {
    return "今天"
  } else if (diffDays === 1) {
    return "昨天"
  } else if (diffDays < 7) {
    return `${diffDays} 天前`
  } else {
    return date.toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }
}
</script>

<style lang="scss" scoped>
.my-agents-page {
  padding: 16px;
}

.my-agents-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding: 8px 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.page-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0;
}

.agent-count {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 8px 0;
}

.empty-description {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0 0 24px 0;
}

.my-agents-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.my-agent-card {
  position: relative;
  display: flex;
  background: var(--color-text-tags);
  border-radius: 8px;
  border: 1px solid var(--color-border-light);
  overflow: hidden;
  transition: all 0.2s cubic-bezier(0.645, 0.045, 0.355, 1);

  &:hover {
    box-shadow: 0 0 1px 1px var(--color-card);

    .card-actions {
      opacity: 1;
    }
  }
}

.agent-card-content {
  flex: 1;
  padding: 16px;
  cursor: pointer;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 8px;
}

.agent-title {
  font-weight: 600;
  font-size: 16px;
  color: var(--color-text);
  margin: 0;
  line-height: 1.4;
  flex: 1;
}

.agent-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  font-size: 20px;
  background: var(--color-primary-light);
  border-radius: 8px;
  flex-shrink: 0;
}

.agent-description {
  min-height: 44px;
  line-height: 1.5;
  color: var(--color-text-secondary);
  margin: 0 0 12px 0;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.agent-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.tag {
  padding: 4px 8px;
  font-size: 12px;
  line-height: 1.2;
  border-radius: 4px;
  color: var(--color-text-secondary);
  background: var(--tags-back);
  white-space: nowrap;
}

.card-footer {
  padding-top: 8px;
  border-top: 1px solid var(--color-border-light);
}

.update-time {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.card-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 12px;
  border-left: 1px solid var(--color-border-light);
  background: var(--color-body-bg);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.delete-message {
  font-size: 14px;
  color: var(--color-text);
  margin: 0;

  strong {
    color: var(--color-primary);
  }
}

.delete-tip {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin: 8px 0 0 0;
}

@media (max-width: 768px) {
  .my-agents-list {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .my-agents-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .card-actions {
    opacity: 1;
  }
}

@media (min-width: 1200px) {
  .my-agents-list {
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  }
}
</style>
