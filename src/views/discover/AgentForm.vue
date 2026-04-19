<template>
  <ElDialog
    v-model="localVisible"
    :title="isEdit ? '编辑助手模板' : '创建助手模板'"
    width="600px"
    :closeOnClickModal="false"
    class="agent-form-dialog"
    @closed="handleClosed"
  >
    <div class="agent-form-wrapper">
      <ElForm ref="formRef" :model="form" :rules="rules" labelWidth="100px" class="agent-form">
        <ElFormItem label="名称" prop="title">
          <ElInput v-model="form.title" placeholder="请输入助手名称" />
        </ElFormItem>

        <ElFormItem label="头像" prop="avatar">
          <div class="avatar-selector">
            <ElInput v-model="form.avatar" placeholder="输入 emoji 或文字" maxlength="10" />
            <div class="avatar-preview">
              <span class="preview-text">{{ form.avatar || "🤖" }}</span>
            </div>
          </div>
          <div class="avatar-suggestions">
            <span v-for="emoji in emojiSuggestions" :key="emoji" class="emoji-suggestion" @click="selectEmoji(emoji)">
              {{ emoji }}
            </span>
          </div>
        </ElFormItem>

        <ElFormItem label="描述" prop="description">
          <ElInput
            v-model="form.description"
            type="textarea"
            :rows="2"
            placeholder="请输入助手描述"
            maxlength="200"
            showWordLimit
          />
        </ElFormItem>

        <ElFormItem label="标签" prop="tags">
          <ElSelect
            v-model="form.tags"
            multiple
            filterable
            allowCreate
            defaultFirstOption
            placeholder="选择或创建标签"
            style="width: 100%"
          >
            <ElOption v-for="tag in commonTags" :key="tag" :label="tag" :value="tag" />
          </ElSelect>
          <div class="form-tip">提示：可以选择已有标签，也可以输入新标签后按回车创建</div>
        </ElFormItem>

        <ElFormItem label="系统提示词" prop="systemRole">
          <ElInput
            v-model="form.systemRole"
            type="textarea"
            :rows="8"
            placeholder="请输入系统提示词，定义助手的角色和行为..."
          />
          <div class="form-tip">系统提示词会指导 AI 如何扮演这个助手角色。例如："你是一位专业的前端开发工程师..."</div>
        </ElFormItem>

        <ElFormItem label="推荐问题">
          <div class="rec-questions">
            <div v-for="(question, index) in form.recQuestion" :key="index" class="question-item">
              <ElInput v-model="form.recQuestion[index]" placeholder="输入一个用户可能会问的问题" />
              <ElButton type="danger" :icon="Delete" circle size="small" @click="removeQuestion(index)" />
            </div>
            <ElButton type="primary" link :icon="Plus" @click="addQuestion"> 添加推荐问题 </ElButton>
          </div>
        </ElFormItem>
      </ElForm>
    </div>

    <template #footer>
      <ElButton @click="localVisible = false">取消</ElButton>
      <ElButton type="primary" :loading="submitting" @click="handleSubmit">
        {{ isEdit ? "保存修改" : "创建助手" }}
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
import { Delete, Plus } from "lucide-vue-next"
import { type FormInstance, type FormRules, ElMessage } from "element-plus"
import { reactive, ref, watch, computed } from "vue"
import type { AgentMeta, MyAgent } from "./composables/useMyAgents"

defineOptions({
  name: "AgentForm",
})

interface Props {
  visible: boolean
  editAgent?: MyAgent | null
}

const props = withDefaults(defineProps<Props>(), {
  editAgent: null,
})

interface Emits {
  (e: "update:visible", visible: boolean): void
  (e: "submit", data: AgentMeta): void
  (e: "cancel"): void
}

const emit = defineEmits<Emits>()

const formRef = ref<FormInstance>()
const submitting = ref(false)

const localVisible = ref(false)

watch(
  () => props.visible,
  (newVal) => {
    localVisible.value = newVal
  },
  { immediate: true }
)

watch(localVisible, (newVal) => {
  emit("update:visible", newVal)
})

const isEdit = computed(() => !!props.editAgent)

const emojiSuggestions = [
  "🤖",
  "👨‍💻",
  "👩‍💻",
  "🎨",
  "📝",
  "🔍",
  "💡",
  "🎯",
  "🚀",
  "⚡",
  "🔧",
  "🛠️",
  "📊",
  "📚",
  "🎮",
  "🎭",
  "💬",
  "🌐",
  "📖",
  "✍️",
  "🧪",
  "⚗️",
  "🎓",
  "🏆",
]

const commonTags = [
  "写作",
  "翻译",
  "代码",
  "软件开发",
  "编程",
  "创意",
  "教育",
  "语言学习",
  "文档",
  "对话",
  "设计",
  "助手",
  "校对",
  "解释",
  "游戏",
  "学习",
  "研究",
  "开发",
  "测试",
  "分析",
  "专家",
  "总结",
]

const form = reactive<AgentMeta & { recQuestion: string[] }>({
  title: "",
  description: "",
  tags: [],
  avatar: "🤖",
  systemRole: "",
  recQuestion: [],
})

const rules: FormRules = {
  title: [{ required: true, message: "请输入助手名称", trigger: "blur" }],
  description: [{ required: true, message: "请输入助手描述", trigger: "blur" }],
  avatar: [{ required: true, message: "请输入头像", trigger: "blur" }],
  systemRole: [{ required: true, message: "请输入系统提示词", trigger: "blur" }],
}

watch(
  () => props.editAgent,
  (agent) => {
    if (agent) {
      form.title = agent.meta.title
      form.description = agent.meta.description
      form.tags = [...agent.meta.tags]
      form.avatar = agent.meta.avatar
      form.systemRole = agent.meta.systemRole
      form.recQuestion = agent.meta.recQuestion ? [...agent.meta.recQuestion] : []
    } else {
      resetForm()
    }
  },
  { immediate: true }
)

const resetForm = () => {
  form.title = ""
  form.description = ""
  form.tags = []
  form.avatar = "🤖"
  form.systemRole = ""
  form.recQuestion = []
  formRef.value?.resetFields()
}

const handleClosed = () => {
  resetForm()
  emit("cancel")
}

const selectEmoji = (emoji: string) => {
  form.avatar = emoji
}

const addQuestion = () => {
  form.recQuestion.push("")
}

const removeQuestion = (index: number) => {
  form.recQuestion.splice(index, 1)
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate((valid) => {
    if (valid) {
      const data: AgentMeta = {
        title: form.title.trim(),
        description: form.description.trim(),
        tags: form.tags.filter((t) => t.trim()),
        avatar: form.avatar.trim(),
        systemRole: form.systemRole.trim(),
        recQuestion: form.recQuestion.filter((q) => q.trim()),
      }

      emit("submit", data)
      emit("update:visible", false)
    } else {
      ElMessage.warning("请填写必填项")
    }
  })
}
</script>

<style lang="scss" scoped>
.agent-form-wrapper {
  max-height: 70vh;
  overflow-y: auto;
  padding-right: 4px;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-thumb {
    background-color: var(--el-scrollbar-bg-color, #c1c1c1);
    border-radius: 3px;

    &:hover {
      background-color: var(--el-scrollbar-hover-bg-color, #a8a8a8);
    }
  }

  &::-webkit-scrollbar-track {
    background-color: transparent;
  }
}

.agent-form {
  padding: 10px 0;
}

.avatar-selector {
  display: flex;
  gap: 12px;
  align-items: center;
}

.avatar-preview {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-primary-light);
  border-radius: 8px;
  flex-shrink: 0;
}

.preview-text {
  font-size: 24px;
}

.avatar-suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.emoji-suggestion {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--tags-back);
  border-radius: 4px;
  cursor: pointer;
  font-size: 18px;
  transition: all 0.2s ease;

  &:hover {
    background: var(--tags-back-hover);
    transform: scale(1.1);
  }
}

.rec-questions {
  width: 100%;
}

.question-item {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  align-items: center;
}

.form-tip {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-top: 4px;
}
</style>
