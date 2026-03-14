import { defineStore } from 'pinia'

const STORAGE_KEY = 'zhihui_prompt_templates'

export interface PromptItem {
  id: string
  name: string
  category: string
  content: string
  createdAt: number
}

const DEFAULT_CATEGORIES = ['数据分析', '用户研究', '市场调研', '产品复盘', '竞品分析']

const defaultExample: PromptItem = {
  id: 'default-example',
  name: '用户留存分析模板',
  category: '数据分析',
  content: '请分析最近30天的用户留存数据,重点关注:1.次日留存率和7日留存率的变化趋势;2.不同用户群体的留存差异;3.影响留存的关键因素;4.提供改进建议。',
  createdAt: 0,
}

function loadFromStorage(): PromptItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [defaultExample]
    const list = JSON.parse(raw)
    return Array.isArray(list) ? list : [defaultExample]
  } catch {
    return [defaultExample]
  }
}

function saveToStorage(list: PromptItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch (_) {}
}

export const usePromptStore = defineStore('prompt', {
  state: () => ({
    list: loadFromStorage() as PromptItem[],
    categories: DEFAULT_CATEGORIES,
    /** 选中提示词后待填入输入框的内容，消费后清空 */
    promptToFill: null as string | null,
  }),
  getters: {
    allPrompts: (state) => state.list,
    filterByKeyword(state) {
      return (keyword: string) => {
        if (!keyword || !keyword.trim()) return state.list
        const k = keyword.trim().toLowerCase()
        return state.list.filter(
          (p) =>
            p.name.toLowerCase().includes(k) ||
            p.category.toLowerCase().includes(k) ||
            p.content.toLowerCase().includes(k),
        )
      }
    },
  },
  actions: {
    setPromptToFill(content: string) {
      this.promptToFill = content
    },
    consumePromptToFill(): string | null {
      const v = this.promptToFill
      this.promptToFill = null
      return v
    },
    add(item: Omit<PromptItem, 'id' | 'createdAt'>) {
      const newItem: PromptItem = {
        ...item,
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        createdAt: Date.now(),
      }
      this.list.unshift(newItem)
      saveToStorage(this.list)
      return newItem
    },
    remove(id: string) {
      this.list = this.list.filter((p) => p.id !== id)
      saveToStorage(this.list)
    },
    update(id: string, patch: Partial<Pick<PromptItem, 'name' | 'category' | 'content'>>) {
      const idx = this.list.findIndex((p) => p.id === id)
      if (idx === -1) return
      this.list[idx] = { ...this.list[idx], ...patch }
      saveToStorage(this.list)
    },
  },
})
