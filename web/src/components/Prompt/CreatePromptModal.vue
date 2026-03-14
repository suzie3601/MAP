<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import type { PromptItem } from '@/store/prompt'
import { usePromptStore } from '@/store/prompt'

const props = defineProps<{ show: boolean }>()
const emit = defineEmits<{ 'update:show': [value: boolean] }>()

const promptStore = usePromptStore()
const name = ref('')
const category = ref('数据分析')
const content = ref('')
const showExample = ref(true)

const charCount = computed(() => (content.value || '').length)

const categories = computed(() => promptStore.categories)

function close() {
  emit('update:show', false)
}

function save() {
  const n = name.value?.trim()
  const c = content.value?.trim()
  if (!n) {
    window.$ModalMessage?.warning?.('请输入提示词名称')
    return
  }
  if (!c) {
    window.$ModalMessage?.warning?.('请输入提示词内容')
    return
  }
  promptStore.add({ name: n, category: category.value, content: c })
  window.$ModalMessage?.success?.('保存成功')
  name.value = ''
  content.value = ''
  category.value = '数据分析'
  close()
}

watch(
  () => props.show,
  (v) => {
    if (!v) return
    name.value = ''
    content.value = ''
    category.value = '数据分析'
    showExample.value = true
  },
)
</script>

<template>
  <n-modal
    :show="show"
    preset="card"
    title="创建提示词"
    style="width: 520px; max-width: 95vw;"
    :bordered="false"
    closable
    @update:show="(v: boolean) => emit('update:show', v)"
  >
    <template #header>
      <div class="flex items-center gap-2">
        <div class="i-hugeicons:document-01 text-20 text-[#10b981]"></div>
        <span class="font-semibold text-[#111]">创建提示词</span>
      </div>
    </template>
    <p class="text-13 text-[#666] mb-4 -mt-2">自定义您的分析提示词模板</p>

    <div class="space-y-4">
      <div>
        <label class="block text-13 font-medium text-[#333] mb-1">提示词名称</label>
        <n-input
          v-model:value="name"
          placeholder="例如: 用户留存分析模板"
          size="medium"
          clearable
          class="rounded-lg"
        />
      </div>
      <div>
        <label class="block text-13 font-medium text-[#333] mb-2">分类</label>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="cat in categories"
            :key="cat"
            class="px-3 py-1.5 rounded-full text-13 cursor-pointer border transition-colors"
            :class="category === cat ? 'bg-[#10b981] text-white border-[#10b981]' : 'bg-white text-[#666] border-gray-200 hover:border-[#10b981]'"
            @click="category = cat"
          >
            {{ cat }}
          </span>
        </div>
      </div>
      <div>
        <label class="block text-13 font-medium text-[#333] mb-1">提示词内容</label>
        <n-input
          v-model:value="content"
          type="textarea"
          placeholder="请输入详细的提示词内容, 描述您希望AI如何分析数据..."
          :autosize="{ minRows: 4, maxRows: 10 }"
          class="rounded-lg"
        />
        <div class="flex justify-between items-center mt-1.5">
          <span class="text-12 text-[#999]">提示: 清晰的提示词能帮助AI更准确地理解您的需求</span>
          <span class="text-12 text-[#999]">{{ charCount }}字符</span>
        </div>
      </div>
      <div class="border border-gray-100 rounded-lg overflow-hidden">
        <div
          class="flex items-center justify-between px-3 py-2.5 bg-gray-50 cursor-pointer"
          @click="showExample = !showExample"
        >
          <div class="flex items-center gap-2">
            <div class="i-hugeicons:bulb-01 text-16 text-amber-500"></div>
            <span class="text-13 font-medium text-[#333]">示例提示词</span>
          </div>
          <div
            class="i-hugeicons:arrow-down-01 text-14 text-[#999] transition-transform"
            :class="{ 'rotate-180': showExample }"
          ></div>
        </div>
        <div v-show="showExample" class="p-3 text-13 text-[#666] bg-white border-t border-gray-100">
          请分析最近30天的用户留存数据,重点关注:1.次日留存率和7日留存率的变化趋势;2.不同用户群体的留存差异;3.影响留存的关键因素;4.提供改进建议。
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <n-button size="medium" @click="close">取消</n-button>
        <n-button type="primary" size="medium" class="bg-[#10b981] border-[#10b981]" @click="save">
          保存提示词
        </n-button>
      </div>
    </template>
  </n-modal>
</template>

<style scoped>
.rotate-180 {
  transform: rotate(180deg);
}
</style>
