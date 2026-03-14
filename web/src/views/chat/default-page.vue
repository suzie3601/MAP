<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue'
import { fetch_datasource_list } from '@/api/datasource'
import { fetch_model_list, set_default_model } from '@/api/aimodel'
import { fetch_skill_list } from '@/api/skill'
import { usePromptStore } from '@/store/prompt'

const props = defineProps<{
  collapsed?: boolean
  pendingPrompt?: string | null
}>()

const emit = defineEmits(['submit'])
const promptStore = usePromptStore()

// 输入与当前选中的能力模块
const composerText = ref('')
const dsList = ref<any[]>([])
const chosenDs = ref<any>(null)
const openDsPicker = ref(false)
const openReportDsPicker = ref(false)
const skillPanelOpen = ref(false)
const skillItems = ref<Array<{ name: string; description: string }>>([])
const skillLoading = ref(false)

// 大模型下拉
const modelList = ref<any[]>([])
const currentModelId = ref<number | null>(null)

const modelSelectOptions = computed(() =>
  modelList.value.map((m) => ({
    label: () => m.name,
    key: m.id,
  })),
)

const currentModelName = computed(() => {
  if (!currentModelId.value) return ''
  const m = modelList.value.find((x) => x.id === currentModelId.value)
  return m?.name || ''
})

async function loadModels() {
  try {
    const res = await fetch_model_list(undefined, 1)
    const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
    modelList.value = list
    if (list.length > 0) {
      const defaultOne = list.find((x: any) => x.default_model) || list[0]
      if (defaultOne) currentModelId.value = defaultOne.id
    }
  } catch (e) {
    console.error('加载大语言模型列表失败:', e)
  }
}

async function onModelSelect(key: number | string) {
  const id = typeof key === 'string' ? parseInt(key) : key
  currentModelId.value = id
  try {
    await set_default_model(id)
    window.$ModalMessage?.success?.('默认模型已更新')
  } catch (e) {
    console.error('更新默认模型失败:', e)
    window.$ModalMessage?.error?.('更新默认模型失败，请重试')
  }
}

onMounted(async () => {
  try {
    const res = await fetch_datasource_list()
    if (res.ok) {
      const data = await res.json()
      dsList.value = data.data || []
    }
  } catch (e) {
    console.error(e)
  }
  await loadModels()
})

// 核心功能模块配置：通用问答、数据问答、深度问数（新建对话默认第一个）
const entryModules = [
  { icon: 'i-hugeicons:ai-chat-02', label: '智能问答', value: 'COMMON_QA', color: '#7E6BF2', placeholder: '先思考后回答，解决更有难度的问题', desc: '基于AI大模型，通过自然语言对话快速获取产品洞察、市场分析和决策建议。' },
  { icon: 'i-hugeicons:database-01', label: '数据问答', value: 'DATABASE_QA', color: '#10b981', placeholder: '连接数据源，进行自然语言查询', desc: '连接多维数据源，用自然语言查询关键业务指标，自动生成可视化报表。' },
  { icon: 'i-hugeicons:search-02', label: '深度问数', value: 'REPORT_QA', color: '#8b5cf6', placeholder: '基于Skill模式，进行深度数据问答与分析', desc: '上传或连接表格数据，通过对话式交互完成数据筛选、汇总和交叉分析。' },
]
// 默认选中第一个模块（通用问答），类型与 entryModules 项一致
const activeModule = ref<{ label: string, value: string, icon: string, color: string, placeholder: string } | null>(entryModules[0])

function onDsChosen(ds: any) {
  chosenDs.value = ds
  if (openReportDsPicker.value) {
    activeModule.value = entryModules.find((e) => e.value === 'REPORT_QA')!
    openReportDsPicker.value = false
  } else if (openDsPicker.value) {
    activeModule.value = entryModules.find((e) => e.value === 'DATABASE_QA')!
    openDsPicker.value = false
  } else {
    activeModule.value = activeModule.value?.value === 'REPORT_QA'
      ? entryModules.find((e) => e.value === 'REPORT_QA')!
      : entryModules.find((e) => e.value === 'DATABASE_QA')!
  }
}

const allowSend = computed(() => composerText.value.trim().length > 0)

function doSubmit(e?: KeyboardEvent) {
  if (e?.shiftKey) return
  if (!allowSend.value) return
  emit('submit', {
    text: composerText.value,
    mode: activeModule.value?.value || 'COMMON_QA',
    datasource_id: chosenDs.value?.id,
  })
  composerText.value = ''
}

const composerPlaceholder = computed(() =>
  activeModule.value?.placeholder ?? '输入您的问题，或使用 # 调用提示词',
)

// 点击上方模块卡片：进入对应对话模式
function onModuleCardClick(mod: typeof entryModules[0]) {
  if (mod.value === 'DATABASE_QA') {
    openDsPicker.value = true
    openReportDsPicker.value = false
    return
  }
  if (mod.value === 'REPORT_QA') {
    openReportDsPicker.value = true
    openDsPicker.value = false
    return
  }
  activeModule.value = mod
  if (mod.value !== 'DATABASE_QA' && mod.value !== 'REPORT_QA') chosenDs.value = null
}

function resetModule() {
  activeModule.value = null
  chosenDs.value = null
  openDsPicker.value = false
  openReportDsPicker.value = false
}

async function loadSkillList() {
  if (skillLoading.value) return
  skillLoading.value = true
  try {
    const res = await fetch_skill_list()
    const data = await res.json()
    if (res.ok && data.code === 200) {
      skillItems.value = Array.isArray(data.data) ? data.data : []
    } else {
      window.$ModalMessage?.error?.(data.msg || '加载技能列表失败')
      skillItems.value = []
    }
  } catch (e) {
    window.$ModalMessage?.error?.('加载技能列表失败')
    skillItems.value = []
  } finally {
    skillLoading.value = false
  }
}

function toggleSkillPanel() {
  if (!skillPanelOpen.value && skillItems.value.length === 0) loadSkillList()
  skillPanelOpen.value = !skillPanelOpen.value
}

// 从侧栏选择提示词后填入首页输入框
watch(
  () => props.pendingPrompt,
  (text) => {
    if (!text) return
    composerText.value = text
    promptStore.consumePromptToFill()
  },
)

// 输入 # 后按关键词筛选提示词
const hashKeyword = computed(() => {
  const t = composerText.value || ''
  if (!t.includes('#')) return ''
  const idx = t.lastIndexOf('#')
  return t.slice(idx + 1).trim()
})
const hashFilteredPrompts = computed(() => promptStore.filterByKeyword(hashKeyword.value))
const showHashPromptList = ref(false)
watch(composerText, (t) => {
  showHashPromptList.value = !!(t && t.includes('#') && hashFilteredPrompts.value.length > 0)
}, { immediate: true })
watch(hashFilteredPrompts, (list) => {
  if (composerText.value?.includes('#') && list.length > 0) showHashPromptList.value = true
})
function applyHashPrompt(content: string) {
  const t = composerText.value || ''
  const idx = t.lastIndexOf('#')
  if (idx === -1) return
  composerText.value = t.slice(0, idx) + content
  showHashPromptList.value = false
}
</script>

<template>
  <div class="dash-root">
    <div
      v-if="modelSelectOptions.length && !props.collapsed"
      class="model-anchor"
    >
      <n-dropdown
        :options="modelSelectOptions"
        placement="bottom-start"
        @select="onModelSelect"
      >
        <div class="model-trigger">
          <span class="model-label">{{ currentModelName || '选择大语言模型' }}</span>
          <div class="model-chevron i-hugeicons:arrow-down-01"></div>
        </div>
      </n-dropdown>
    </div>

    <div class="main-block">
      <!-- 欢迎区 -->
      <div class="welcome-block">
        <div class="welcome-inner">
          <div class="brand-title">
            <span class="brand-a">智汇</span>
            <span class="brand-dot">·</span>
            <span class="brand-b">分析平台</span>
          </div>
          <p class="welcome-desc">
            多智能体协同的产品分析支持系统，通过自然语言对话，帮助您快速完成数据查询、用户分析和市场调研，生成专业的分析报告。
          </p>
        </div>
      </div>

      <!-- 核心功能模块：三个卡片在输入框上方 -->
      <section class="core-modules">
        <h3 class="core-modules-title">核心功能模块</h3>
        <div class="core-modules-grid">
          <template v-for="mod in entryModules" :key="mod.value">
            <!-- 数据问答：点击打开数据源选择 -->
            <n-popover
              v-if="mod.value === 'DATABASE_QA'"
              trigger="click"
              v-model:show="openDsPicker"
              placement="bottom"
              :show-arrow="false"
              class="!p-0"
              style="padding: 0;"
              @clickoutside="openDsPicker = false"
            >
              <template #trigger>
                <div
                  class="module-card"
                  :class="{ 'module-card-active': activeModule?.value === mod.value }"
                  @click="onModuleCardClick(mod)"
                >
                  <div class="module-card-icon" :style="{ color: mod.color }">
                    <div :class="mod.icon" class="icon-svg"></div>
                  </div>
                  <div class="module-card-title">{{ mod.label }}</div>
                  <div class="module-card-desc">{{ mod.desc }}</div>
                </div>
              </template>
              <div class="ds-picker-panel">
                <div class="ds-picker-list">
                  <div
                    v-for="ds in dsList"
                    :key="ds.id"
                    class="ds-picker-item"
                    :class="{ 'ds-picker-item-selected': chosenDs?.id === ds.id }"
                    @click="onDsChosen(ds)"
                  >
                    <div class="ds-picker-item-icon">
                      <div class="i-hugeicons:database-01 text-15"></div>
                    </div>
                    <span class="ds-picker-item-name">{{ ds.name }}-{{ ds.type || 'Datasource' }}</span>
                    <div v-if="chosenDs?.id === ds.id" class="ds-picker-item-check">
                      <div class="i-hugeicons:tick-02 text-15"></div>
                    </div>
                  </div>
                  <div v-if="!dsList.length" class="ds-picker-empty">
                    <div class="i-hugeicons:database-01 text-24 opacity-20"></div>
                    <span>暂无可用数据源</span>
                  </div>
                </div>
              </div>
            </n-popover>
            <!-- 深度问数：点击打开数据源选择 -->
            <n-popover
              v-else-if="mod.value === 'REPORT_QA'"
              trigger="click"
              v-model:show="openReportDsPicker"
              placement="bottom"
              :show-arrow="false"
              class="!p-0"
              style="padding: 0;"
              @clickoutside="openReportDsPicker = false"
            >
              <template #trigger>
                <div
                  class="module-card"
                  :class="{ 'module-card-active': activeModule?.value === mod.value }"
                  @click="onModuleCardClick(mod)"
                >
                  <div class="module-card-icon" :style="{ color: mod.color }">
                    <div :class="mod.icon" class="icon-svg"></div>
                  </div>
                  <div class="module-card-title">{{ mod.label }}</div>
                  <div class="module-card-desc">{{ mod.desc }}</div>
                </div>
              </template>
              <div class="ds-picker-panel">
                <div class="ds-picker-list">
                  <div
                    v-for="ds in dsList"
                    :key="ds.id"
                    class="ds-picker-item"
                    :class="{ 'ds-picker-item-selected': chosenDs?.id === ds.id }"
                    @click="onDsChosen(ds)"
                  >
                    <div class="ds-picker-item-icon">
                      <div class="i-hugeicons:database-01 text-15"></div>
                    </div>
                    <span class="ds-picker-item-name">{{ ds.name }}-{{ ds.type || 'Datasource' }}</span>
                    <div v-if="chosenDs?.id === ds.id" class="ds-picker-item-check">
                      <div class="i-hugeicons:tick-02 text-15"></div>
                    </div>
                  </div>
                  <div v-if="!dsList.length" class="ds-picker-empty">
                    <div class="i-hugeicons:database-01 text-24 opacity-20"></div>
                    <span>暂无可用数据源</span>
                  </div>
                </div>
              </div>
            </n-popover>
            <!-- 智能问答：直接进入 -->
            <div
              v-else
              class="module-card"
              :class="{ 'module-card-active': activeModule?.value === mod.value }"
              @click="onModuleCardClick(mod)"
            >
              <div class="module-card-icon" :style="{ color: mod.color }">
                <div :class="mod.icon" class="icon-svg"></div>
              </div>
              <div class="module-card-title">{{ mod.label }}</div>
              <div class="module-card-desc">{{ mod.desc }}</div>
            </div>
          </template>
        </div>
      </section>

      <!-- 输入框区域（在核心模块下方） -->
      <div class="composer-card">
        <div class="composer-body relative">
          <n-input
            v-model:value="composerText"
            type="textarea"
            :placeholder="composerPlaceholder"
            :autosize="{ minRows: 3, maxRows: 8 }"
            class="composer-input"
            @keydown.enter.prevent="doSubmit"
          />
          <!-- # 调用提示词：关键词筛选列表 -->
          <div
            v-show="showHashPromptList && hashFilteredPrompts.length"
            class="hash-prompt-dropdown"
          >
            <div
              v-for="p in hashFilteredPrompts"
              :key="p.id"
              class="hash-prompt-item"
              @click="applyHashPrompt(p.content)"
            >
              <span class="hash-prompt-name">{{ p.name }}</span>
              <span class="hash-prompt-cat">{{ p.category }}</span>
            </div>
          </div>
        </div>
        <div class="composer-footer">
          <div class="composer-left">
            <template v-if="activeModule">
              <div
                class="mode-pill"
                :style="{
                  color: activeModule.color,
                  borderColor: `${activeModule.color}30`,
                  backgroundColor: `${activeModule.color}10`,
                }"
              >
                <div :class="activeModule.icon" class="pill-icon"></div>
                <span class="pill-text">{{ activeModule.label }}</span>
                <span
                  v-if="(activeModule.value === 'DATABASE_QA' || activeModule.value === 'REPORT_QA') && chosenDs"
                  class="pill-ds"
                >
                  | {{ chosenDs.name }}
                </span>
                <div class="i-hugeicons:cancel-01 pill-close" @click.stop="resetModule"></div>
              </div>
              <n-popover
                v-if="activeModule.value === 'REPORT_QA'"
                trigger="manual"
                v-model:show="skillPanelOpen"
                placement="bottom-start"
                :show-arrow="true"
                style="padding: 0; max-width: 320px;"
                @clickoutside="skillPanelOpen = false"
              >
                <template #trigger>
                  <div class="skill-dot-wrap" :style="{ color: activeModule.color }" @click.stop="toggleSkillPanel">
                    <div class="skill-dot"></div>
                  </div>
                </template>
                <div class="skill-panel">
                  <div class="skill-panel-head">
                    <div class="i-hugeicons:magic-wand-01 text-18 mr-2" style="color: #8b5cf6;"></div>
                    <span class="font-semibold">可用技能</span>
                  </div>
                  <div class="skill-panel-body">
                    <div v-if="skillLoading" class="flex items-center justify-center py-8">
                      <n-spin size="small" />
                      <span class="ml-2 text-gray-500">加载中...</span>
                    </div>
                    <div v-else-if="!skillItems.length" class="flex flex-col items-center justify-center py-8 text-gray-400">
                      <div class="i-hugeicons:search-02 text-24 opacity-20 mb-2"></div>
                      <span class="text-13">暂无可用技能</span>
                    </div>
                    <div v-else class="skill-list">
                      <div v-for="s in skillItems" :key="s.name" class="skill-row">
                        <div class="skill-row-head">
                          <div class="i-hugeicons:magic-wand-01 text-16"></div>
                          <span class="skill-row-name">{{ s.name }}</span>
                        </div>
                        <div class="skill-row-desc">{{ s.description || '暂无描述' }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </n-popover>
            </template>
            <span v-else class="composer-hint">选择上方模块开始对话，或直接输入问题</span>
          </div>
          <div class="composer-right">
            <div
              class="send-btn"
              :class="{ disabled: !allowSend }"
              @click="doSubmit()"
            >
              <div class="i-hugeicons:arrow-up-01 text-white text-20 font-bold"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "sass:color";
$font-base: "Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
$primary: #6366f1;
$primary-dark: #4f46e5;
$primary-bg: rgba(99, 102, 241, 0.08);
$text-main: #1e293b;
$text-sub: #64748b;
$text-muted: #94a3b8;
$border: #e2e8f0;
$bg-subtle: #f8fafc;
$radius-sm: 8px;
$radius-md: 12px;
$radius-lg: 16px;
$radius-xl: 24px;
$radius-full: 9999px;
$shadow-m: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
$shadow-l: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
$shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);

.dash-root {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-height: 100%;
  width: 100%;
  background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  position: relative;
  padding-bottom: 24px;
}

.model-anchor {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 10;
}

.model-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: $radius-sm;
  border: 1px solid transparent;
  &:hover {
    background-color: $bg-subtle;
    border-color: $border;
    .model-chevron { color: $text-sub; transform: translateY(1px); }
  }
}

.model-label {
  font-size: 14px;
  font-weight: 500;
  color: $text-main;
  font-family: $font-base;
}

.model-chevron {
  font-size: 16px;
  color: $text-muted;
  transition: all 0.2s ease;
}

.main-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 920px;
  padding: 48px 24px 24px;
}

.welcome-block {
  text-align: center;
  margin-bottom: 40px;
  width: 100%;
}

.welcome-inner {
  max-width: 640px;
  margin: 0 auto;
}

.brand-title {
  font-size: 28px;
  font-weight: 700;
  color: $text-main;
  margin-bottom: 12px;
  font-family: $font-base;
  .brand-a { color: $primary; }
  .brand-dot { color: $text-muted; margin: 0 2px; }
  .brand-b { color: $text-main; }
}

.welcome-desc {
  font-size: 14px;
  color: $text-sub;
  line-height: 1.65;
  margin: 0;
  font-family: $font-base;
}

.core-modules {
  width: 100%;
  margin-bottom: 32px;
}

.core-modules-title {
  font-size: 15px;
  font-weight: 600;
  color: $text-main;
  margin: 0 0 16px 0;
  font-family: $font-base;
}

.core-modules-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.module-card {
  background: #fff;
  border: 1px solid $border;
  border-radius: $radius-lg;
  padding: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
  &:hover {
    border-color: color.adjust($border, $lightness: -8%);
    box-shadow: $shadow-m;
  }
  &.module-card-active {
    border-color: $primary;
    box-shadow: 0 0 0 2px $primary-bg;
  }
}

.module-card-icon {
  width: 40px;
  height: 40px;
  border-radius: $radius-md;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
  background: $bg-subtle;
  .icon-svg { font-size: 20px; }
}

.module-card-title {
  font-size: 15px;
  font-weight: 600;
  color: $text-main;
  margin-bottom: 6px;
  font-family: $font-base;
}

.module-card-desc {
  font-size: 13px;
  color: $text-sub;
  line-height: 1.5;
  font-family: $font-base;
}

.ds-picker-panel {
  min-width: 220px;
  max-width: 280px;
  background: #fff;
  border-radius: 12px;
  box-shadow: $shadow-xl;
  border: 1px solid $border;
  padding: 12px;
}

.ds-picker-list {
  max-height: 360px;
  overflow-y: auto;
  &::-webkit-scrollbar { width: 6px; }
  &::-webkit-scrollbar-thumb { background: $border; border-radius: 3px; }
}

.ds-picker-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: $radius-sm;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 4px;
  &:hover, &.ds-picker-item-selected {
    background: #f5f3ff;
    border: 1px solid #ddd6fe;
  }
}

.ds-picker-item-icon {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: $bg-subtle;
  display: flex;
  align-items: center;
  justify-content: center;
  color: $text-sub;
}

.ds-picker-item-name {
  flex: 1;
  font-size: 14px;
  color: $text-main;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.ds-picker-item-check { color: $primary; }
.ds-picker-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: $text-muted;
  font-size: 13px;
}

.composer-card {
  width: 100%;
  max-width: 880px;
  background: #fff;
  border-radius: $radius-xl;
  box-shadow: $shadow-l;
  border: 1px solid $border;
  padding: 24px;
  transition: all 0.2s ease;
  &:focus-within {
    border-color: $primary;
    box-shadow: $shadow-xl, 0 0 0 3px $primary-bg;
  }
}

.composer-body { width: 100%; margin-bottom: 8px; }

.composer-input {
  --n-border: none !important;
  --n-border-hover: none !important;
  --n-border-focus: none !important;
  --n-box-shadow: none !important;
  background: transparent !important;
  font-family: $font-base;
  font-size: 15px;
  :deep(.n-input__textarea-el) {
    padding: 0;
    min-height: 80px;
    color: $text-main;
    font-size: 15px;
    line-height: 1.7;
  }
  :deep(.n-input__placeholder) { color: $text-muted; }
}

.composer-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid rgba($border, 0.5);
}

.composer-left { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
.composer-hint { font-size: 13px; color: $text-muted; font-family: $font-base; }
.composer-right { flex-shrink: 0; }

.mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: $radius-full;
  font-size: 13px;
  font-weight: 500;
  font-family: $font-base;
  cursor: default;
  .pill-icon { font-size: 16px; }
  .pill-text, .pill-ds { font-weight: 500; }
  .pill-close { cursor: pointer; opacity: 0.6; margin-left: 4px; font-size: 14px; }
  .pill-close:hover { opacity: 1; }
}

.send-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, $primary 0%, $primary-dark 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px rgba($primary, 0.35);
  &:hover:not(.disabled) {
    transform: scale(1.06);
    box-shadow: 0 6px 16px rgba($primary, 0.45);
  }
  &.disabled {
    background: $border;
    cursor: not-allowed;
    opacity: 0.6;
    box-shadow: none;
  }
}

.skill-dot-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  cursor: pointer;
  border-radius: 50%;
  &:hover { background: rgba(139, 92, 246, 0.1); transform: scale(1.1); }
}

.skill-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 4px currentColor;
}

.skill-panel {
  background: #fff;
  border-radius: $radius-lg;
  overflow: hidden;
  box-shadow: $shadow-xl;
  max-width: 320px;
}

.skill-panel-head {
  padding: 12px 16px;
  border-bottom: 1px solid $border;
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.05) 0%, rgba(139, 92, 246, 0.02) 100%);
  display: flex;
  align-items: center;
  font-size: 14px;
  color: $text-main;
}

.skill-panel-body {
  max-height: 360px;
  overflow-y: auto;
  padding: 10px 12px;
  &::-webkit-scrollbar { width: 6px; }
  &::-webkit-scrollbar-thumb { background: $border; border-radius: 3px; }
}

.skill-list { display: flex; flex-direction: column; gap: 10px; }

.skill-row {
  padding: 12px 14px;
  border-radius: $radius-md;
  border: 1px solid $border;
  background: $bg-subtle;
  transition: all 0.2s;
  &:hover {
    border-color: rgba(139, 92, 246, 0.3);
    background: rgba(139, 92, 246, 0.05);
  }
}

.skill-row-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.skill-row-name { font-size: 13px; font-weight: 600; color: $text-main; }
.skill-row-desc { font-size: 12px; color: $text-sub; line-height: 1.5; margin-left: 22px; }

.hash-prompt-dropdown {
  position: absolute;
  left: 0;
  right: 0;
  top: 100%;
  margin-top: 4px;
  max-height: 220px;
  overflow-y: auto;
  background: #fff;
  border: 1px solid $border;
  border-radius: $radius-md;
  box-shadow: $shadow-l;
  z-index: 20;
}
.hash-prompt-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  cursor: pointer;
  font-size: 13px;
  border-bottom: 1px solid rgba($border, 0.5);
  transition: background 0.15s;
}
.hash-prompt-item:last-child { border-bottom: none; }
.hash-prompt-item:hover { background: #f5f3ff; }
.hash-prompt-name { color: $text-main; font-weight: 500; }
.hash-prompt-cat { color: $text-muted; font-size: 12px; }
</style>
