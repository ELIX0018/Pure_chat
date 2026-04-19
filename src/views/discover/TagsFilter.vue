<template>
  <div class="tags-filter">
    <div class="tags-filter__header">
      <span class="tags-filter__label">标签筛选：</span>
      <ElButton v-if="selectedTags.length > 0" type="text" size="small" @click="handleClearAll"> 清除全部 </ElButton>
    </div>
    <div class="tags-filter__tags">
      <ElTag
        v-for="tag in displayedTags"
        :key="tag.name"
        :type="isSelected(tag.name) ? 'primary' : 'info'"
        :effect="isSelected(tag.name) ? 'dark' : 'plain'"
        class="tag-item"
        @click="toggleTag(tag.name)"
      >
        {{ tag.name }}
        <span class="tag-count">({{ tag.count }})</span>
      </ElTag>
      <ElTag v-if="hasMoreTags" type="warning" effect="plain" class="tag-item more-btn" @click="openMoreDialog">
        更多 (+{{ hiddenTagsCount }})
      </ElTag>
    </div>

    <ElDialog
      v-model="moreDialogVisible"
      title="选择标签"
      width="520px"
      :closeOnClickModal="false"
      class="tags-more-dialog"
    >
      <div class="tags-more-content">
        <div class="search-wrapper">
          <ElInput v-model="searchKeyword" placeholder="搜索标签..." :prefixIcon="Search" clearable />
        </div>
        <div v-if="selectedTags.length > 0" class="selected-summary">
          <span class="selected-label">已选择 {{ selectedTags.length }} 个标签：</span>
          <div class="selected-tags">
            <ElTag
              v-for="tag in selectedTags"
              :key="tag"
              type="primary"
              effect="dark"
              size="small"
              closable
              class="selected-tag"
              @close="toggleTag(tag)"
            >
              {{ tag }}
            </ElTag>
          </div>
        </div>
        <div class="tags-list">
          <div
            v-for="tag in filteredAllTags"
            :key="tag.name"
            class="tag-option"
            :class="[{ 'is-selected': isSelected(tag.name) }]"
            @click="toggleTag(tag.name)"
          >
            <span class="tag-name">{{ tag.name }}</span>
            <span class="tag-count-info">
              <ElIcon v-if="isSelected(tag.name)" class="check-icon"><Check /></ElIcon>
              <span>{{ tag.count }} 个模型</span>
            </span>
          </div>
          <div v-if="filteredAllTags.length === 0" class="empty-tags">没有找到匹配的标签</div>
        </div>
      </div>
      <template #footer>
        <ElButton v-if="selectedTags.length > 0" @click="handleClearAll">清除全部</ElButton>
        <ElButton @click="moreDialogVisible = false">关闭</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
import { Search, Check } from "lucide-vue-next"
import { computed, ref } from "vue"

defineOptions({
  name: "TagsFilter",
})

interface TagWithCount {
  name: string
  count: number
}

interface Props {
  allTags: TagWithCount[]
  selectedTags: string[]
}

const props = defineProps<Props>()

interface Emits {
  (e: "update:selectedTags", tags: string[]): void
  (e: "change", tags: string[]): void
}

const emit = defineEmits<Emits>()

const MAX_DISPLAY_TAGS = 10

const searchKeyword = ref("")
const moreDialogVisible = ref(false)

const displayedTags = computed(() => {
  const selectedFirst: TagWithCount[] = []
  const others: TagWithCount[] = []

  props.allTags.forEach((tag) => {
    if (isSelected(tag.name)) {
      selectedFirst.push(tag)
    } else {
      others.push(tag)
    }
  })

  const sorted = [...selectedFirst, ...others]
  return sorted.slice(0, MAX_DISPLAY_TAGS)
})

const hasMoreTags = computed(() => {
  return props.allTags.length > MAX_DISPLAY_TAGS
})

const hiddenTagsCount = computed(() => {
  return Math.max(0, props.allTags.length - MAX_DISPLAY_TAGS)
})

const filteredAllTags = computed(() => {
  if (!searchKeyword.value.trim()) {
    const selectedFirst: TagWithCount[] = []
    const others: TagWithCount[] = []

    props.allTags.forEach((tag) => {
      if (isSelected(tag.name)) {
        selectedFirst.push(tag)
      } else {
        others.push(tag)
      }
    })

    return [...selectedFirst, ...others]
  }

  const keyword = searchKeyword.value.toLowerCase()
  return props.allTags.filter((tag) => tag.name.toLowerCase().includes(keyword))
})

const isSelected = (tagName: string) => {
  return props.selectedTags.includes(tagName)
}

const toggleTag = (tagName: string) => {
  let newSelectedTags: string[]
  if (isSelected(tagName)) {
    newSelectedTags = props.selectedTags.filter((t) => t !== tagName)
  } else {
    newSelectedTags = [...props.selectedTags, tagName]
  }
  emit("update:selectedTags", newSelectedTags)
  emit("change", newSelectedTags)
}

const handleClearAll = () => {
  emit("update:selectedTags", [])
  emit("change", [])
}

const openMoreDialog = () => {
  searchKeyword.value = ""
  moreDialogVisible.value = true
}
</script>

<style lang="scss" scoped>
.tags-filter {
  padding: 12px 16px;
  background: var(--color-body-bg);
  border-bottom: 1px solid var(--color-border-default);

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  &__label {
    font-size: 14px;
    color: var(--color-text-secondary);
    font-weight: 500;
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
}

.tag-item {
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 4px;

  &:hover {
    transform: translateY(-1px);
  }

  &.more-btn {
    font-weight: 500;
  }
}

.tag-count {
  opacity: 0.8;
  font-size: 12px;
}

.tags-more-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.search-wrapper {
  position: sticky;
  top: 0;
  z-index: 1;
  padding-bottom: 4px;
}

.selected-summary {
  padding: 12px;
  background: var(--tags-back);
  border-radius: 8px;
}

.selected-label {
  display: block;
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 8px;
}

.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.selected-tag {
  margin: 0;
}

.tags-list {
  max-height: 320px;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;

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

.tag-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid var(--color-border-light);
  background: var(--color-text-tags);

  &:hover {
    background: var(--tags-back);
    border-color: var(--color-primary-light);
  }

  &.is-selected {
    background: var(--color-primary-light);
    border-color: var(--color-primary);

    .tag-name {
      color: var(--color-primary);
      font-weight: 500;
    }
  }
}

.tag-name {
  font-size: 14px;
  color: var(--color-text);
}

.tag-count-info {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.check-icon {
  color: var(--color-primary);
}

.empty-tags {
  grid-column: span 2;
  text-align: center;
  padding: 40px;
  color: var(--color-text-secondary);
  font-size: 14px;
}
</style>
