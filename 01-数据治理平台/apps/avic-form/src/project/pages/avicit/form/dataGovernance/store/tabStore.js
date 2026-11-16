import Vue from 'vue'

// 轻量级多 Tab 工作区状态管理
// 负责管理：当前打开的页签列表、激活页签、以及与 keep-alive 联动的 include 列表
// 注意：基于 Vue.observable 实现，并非 Vuex —— actions 直接操作闭包内的 state，
//       不再使用 Vuex 的 { commit, state } 上下文，避免 "commit is not a function"

const createStore = () => {
  const state = {
    tabs: [],           // [{ path, title, icon, component, closable, params }]
    activePath: '',
    activeTab: null     // 响应式当前激活 tab 对象，供顶栏渲染使用
  }

  const refreshActiveTab = () => {
    state.activeTab = state.tabs.find(t => t.path === state.activePath) || null
  }

  return {
    state,
    actions: {
      // 打开（或切换）标签页：已存在则更新参数，不存在则新增并激活
      openTab(tab) {
        const exists = state.tabs.find(t => t.path === tab.path)
        if (exists) {
          if (tab.params !== undefined) exists.params = tab.params
        } else {
          state.tabs.push({
            closable: true,
            ...tab
          })
        }
        if (state.activePath !== tab.path) {
          state.activePath = tab.path
        }
        refreshActiveTab()
      },
      // 关闭指定标签页，返回新的激活路径
      closeTab(path) {
        const idx = state.tabs.findIndex(t => t.path === path)
        if (idx === -1) return state.activePath
        state.tabs.splice(idx, 1)
        // 如果关闭的是当前激活页，需要决定新激活页
        if (state.activePath === path) {
          const nextTab = state.tabs[idx] || state.tabs[idx - 1]
          state.activePath = nextTab ? nextTab.path : ''
        }
        refreshActiveTab()
        return state.activePath
      },
      // 切换到指定标签页（仅当已存在时生效）
      switchTab(path) {
        if (state.tabs.find(t => t.path === path)) {
          state.activePath = path
          refreshActiveTab()
        }
      },
      // 关闭其他标签页，仅保留指定标签
      clearOthers(path) {
        state.tabs = state.tabs.filter(t => t.path === path)
        state.activePath = state.tabs.length ? state.tabs[0].path : ''
        refreshActiveTab()
      },
      // 关闭全部标签页
      clearAll() {
        state.tabs = []
        state.activePath = ''
        refreshActiveTab()
      },
      // 更新指定标签页的参数
      updateParams(path, params) {
        const tab = state.tabs.find(t => t.path === path)
        if (tab) {
          tab.params = params
          refreshActiveTab()
        }
      }
    },
    // 保留 getters 命名空间以兼容现有调用
    getters: {
      activeTab() {
        return state.activeTab
      },
      keepAliveInclude() {
        return state.tabs.map(t => t.component).filter(Boolean)
      }
    }
  }
}

export const adminTabStore = Vue.observable(createStore())
export const businessTabStore = Vue.observable(createStore())