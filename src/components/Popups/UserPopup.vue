<template>
  <ElDialog v-model="open" center alignCenter appendToBody width="480" @close="handleClose">
    <div class="user-info-container">
      <div class="avatar-section">
        <ElDropdown trigger="click">
          <div class="avatar">
            <span v-if="userStore.userLocalStore.native">
              {{ userStore.userLocalStore.native }}
            </span>
            <ElAvatar v-else class="w-70 h-70" :src="userStore.getUserAvatar" />
          </div>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem v-for="item in menu" :key="item.key" @click="item.onClick">
                {{ item.label }}
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <EmojiMart
          v-if="showEmojiPickerFlag"
          class="emoji-picker"
          @onClose="setShowEmojiPickerFlag(false)"
          @emojiSelected="handleEmojiSelect"
        />
      </div>

      <ElForm ref="formRef" :model="formData" :rules="formRules" class="form-wrapper">
        <div class="form-section">
          <ElFormItem prop="userName">
            <label class="form-label">用户名</label>
            <ElInput v-model="formData.userName" placeholder="请输入用户名" />
          </ElFormItem>

          <ElFormItem prop="occupation">
            <label class="form-label">职业</label>
            <ElInput v-model="formData.occupation" placeholder="请输入您的职业" />
          </ElFormItem>

          <ElFormItem prop="workField">
            <label class="form-label">工作领域</label>
            <ElInput v-model="formData.workField" placeholder="请输入您的工作领域" />
          </ElFormItem>

          <ElFormItem prop="age">
            <label class="form-label">年龄</label>
            <ElInput v-model="formData.age" type="number" placeholder="请输入您的年龄（0-99）" />
          </ElFormItem>

          <ElFormItem prop="skills">
            <label class="form-label">技能</label>
            <ElInput v-model="formData.skills" type="textarea" :rows="2" placeholder="请输入您的技能，用逗号分隔" />
          </ElFormItem>

          <div class="form-item switch-item">
            <label class="form-label">信息用于优化提示词</label>
            <div class="switch-wrapper">
              <ElSwitch v-model="formData.enableOptimizePrompt" @change="handleSwitchChange" />
              <span class="switch-hint">开启后将个人信息补充到AI提示词中</span>
            </div>
          </div>
        </div>
      </ElForm>

      <div class="footer-section">
        <ElButton @click="handleClose">取消</ElButton>
        <ElButton type="primary" @click="handleSubmit">保存</ElButton>
      </div>
    </div>
  </ElDialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from "element-plus"
import EmojiMart from "@/components/EmojiMart/index.vue"
import { useState } from "@/hooks/useState"
import { useUserStore } from "@/stores/modules/user"
import { createFileInput, fileToBase64 } from "@pure/utils"
import { ElMessageBox } from "element-plus"

interface FormData {
  userName: string
  occupation: string
  workField: string
  age: string
  skills: string
  enableOptimizePrompt: boolean
}

const formRef = useTemplateRef<FormInstance>("formRef")
const formData = ref<FormData>({
  userName: "",
  occupation: "",
  workField: "",
  age: "",
  skills: "",
  enableOptimizePrompt: false,
})

const [open, setOpen] = useState(false)
const [showEmojiPickerFlag, setShowEmojiPickerFlag] = useState(false)

const userStore = useUserStore()

const formRules: FormRules = {
  age: [
    {
      validator: (rule, value, callback) => {
        if (value === "" || value === null || value === undefined) {
          callback()
        } else {
          const ageNum = Number(value)
          if (isNaN(ageNum) || ageNum < 0 || ageNum > 99) {
            callback(new Error("年龄必须是0-99之间的数字"))
          } else {
            callback()
          }
        }
      },
      trigger: "blur",
    },
  ],
}

const menu = [
  {
    key: "upload",
    label: "图片上传",
    onClick: () => {
      handleUploadProfile()
    },
  },
  {
    key: "emoji",
    label: "表情选择",
    onClick: () => {
      handleEmojiClick()
    },
  },
  {
    key: "reset",
    label: "重置头像",
    onClick: () => {
      handleReset()
    },
  },
]

const show = () => {
  setOpen(true)
  formData.value = {
    userName: userStore.userLocalStore.userName || "",
    occupation: userStore.userLocalStore.occupation || "",
    workField: userStore.userLocalStore.workField || "",
    age: userStore.userLocalStore.age || "",
    skills: userStore.userLocalStore.skills || "",
    enableOptimizePrompt: userStore.userLocalStore.enableOptimizePrompt || false,
  }
}

const handleClose = () => {
  setOpen(false)
}

const handleSwitchChange = (val: boolean) => {
  if (val) {
    ElMessageBox.confirm("此功能会将您的个人信息输入到大模型中，请注意保护隐私", "隐私提示", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(() => {
        formData.value.enableOptimizePrompt = true
      })
      .catch(() => {
        formData.value.enableOptimizePrompt = false
      })
  } else {
    formData.value.enableOptimizePrompt = false
  }
}

const handleSubmit = async () => {
  if (formRef.value) {
    try {
      await formRef.value.validate()
    } catch (error) {
      return
    }
  }

  userStore.setUserLocalStore({
    userName: formData.value.userName.trim(),
    occupation: formData.value.occupation.trim(),
    workField: formData.value.workField.trim(),
    age: formData.value.age.trim(),
    skills: formData.value.skills.trim(),
    enableOptimizePrompt: formData.value.enableOptimizePrompt,
  })
  window.$message?.success("保存成功")
  handleClose()
}

const handleEmojiSelect = (data) => {
  userStore.setUserLocalStore({ native: data.native, avatar: "" })
}

const handleUploadProfile = async () => {
  createFileInput({
    accept: ["image/png", "image/jpeg", "image/gif"],
    onChange: async (file) => {
      if (file && file.length > 0) {
        const base64 = await fileToBase64(file[0]!)
        userStore.setUserLocalStore({ avatar: base64, native: "" })
      }
    },
  })
}

const handleEmojiClick = async () => {
  setShowEmojiPickerFlag(true)
}

const handleReset = async () => {
  userStore.setUserLocalStore({ native: "", avatar: "" })
}

defineExpose({ show })
</script>

<style lang="scss" scoped>
.user-info-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-height: 80vh;
}

.form-wrapper {
  flex: 1;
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

.avatar-section {
  display: flex;
  justify-content: center;
  position: relative;
  flex-shrink: 0;
}

.avatar {
  --color-border: #00000019;
  --color-background-soft: rgba(0, 0, 0, 0.04);
  cursor: pointer;
  width: 80px;
  height: 80px;
  border-radius: 20%;
  background-color: var(--color-background-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  transition: opacity 0.3s ease 0s;
  border: 0.5px solid var(--color-border);
}

.emoji-picker {
  position: absolute;
  z-index: 99;
  top: 90px;
  left: 50%;
  transform: translateX(-50%);
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-label {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-default);
  margin-bottom: 6px;
  display: block;
}

.switch-item {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-top: 1px solid var(--color-border-light);
  border-bottom: 1px solid var(--color-border-light);
  margin-top: 8px;
}

.switch-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
}

.switch-hint {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.footer-section {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 10px;
  flex-shrink: 0;
}

:deep(.el-form-item) {
  margin-bottom: 0;
}

:deep(.el-form-item__error) {
  padding-top: 4px;
}
</style>
