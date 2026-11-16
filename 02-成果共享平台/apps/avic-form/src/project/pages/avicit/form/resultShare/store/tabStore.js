import Vue from 'vue'

// 轻量级多 Tab 工作区状态管理（与数据治理前端 tabStore 同构）
// 负责管理：当前打开的页签列表、激活页签
// 注意：基于 Vue.observable 实现，并非 Vuex —— actions 直接操作闭包内的 state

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
        if (state.activePath === path) {
          const nextTab = state.tabs[idx] || state.tabs[idx - 1]
          state.activePath = nextTab ? nextTab.path : ''
        }
        refreshActiveTab()
        return state.activePath
      },
      switchTab(path) {
        if (state.tabs.find(t => t.path === path)) {
          state.activePath = path
          refreshActiveTab()
        }
      },
      clearOthers(path) {
        state.tabs = state.tabs.filter(t => t.path === path)
        state.activePath = state.tabs.length ? state.tabs[0].path : ''
        refreshActiveTab()
      },
      clearAll() {
        state.tabs = []
        state.activePath = ''
        refreshActiveTab()
      },
      updateParams(path, params) {
        const tab = state.tabs.find(t => t.path === path)
        if (tab) {
          tab.params = params
          refreshActiveTab()
        }
      }
    },
    getters: {
      activeTab() {
        return state.activeTab
      }
    }
  }
}

export const adminTabStore = Vue.observable(createStore())
export const businessTabStore = Vue.observable(createStore())

export default { adminTabStore, businessTabStore }
