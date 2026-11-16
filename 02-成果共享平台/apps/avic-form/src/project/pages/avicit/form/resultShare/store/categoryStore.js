/**
 * 种类 / 字段定义共享状态（pinia）
 *
 * 职责：
 *   - 缓存种类树与「当前选中分类」
 *   - 缓存当前分类的字段定义（列表列 / 表单 / 筛选 / 详情 四处同源）
 *   - 提供 optionsMap（fieldKey → 选项列表），供列表/表单/筛选显示选项显示名
 *
 * 用法（Options API）：
 *   import { mapState, mapActions } from 'pinia'
 *   import { useCategoryStore } from '../store/categoryStore'
 */
import { defineStore } from 'pinia'
import resultCategoryService from '../data/resultCategoryService'
import resultFieldDefService from '../data/resultFieldDefService'
import resultDictService from '../data/resultDictService'

export const useCategoryStore = defineStore('category', {
  state: () => ({
    tree: [],                 // 种类树（原始结构）
    flat: [],                 // 扁平列表
    treeLoading: false,
    treeError: '',
    selectedCategoryId: null, // 当前选中分类（null = 全部成果）
    fieldDefs: [],            // 当前分类的字段定义（全部，含停用）
    fieldDefsLoading: false,
    optionsMap: {}            // { fieldKey: [{value,label}] }
  }),

  getters: {
    /** 启用字段 */
    enabledFieldDefs: state => state.fieldDefs.filter(d => d.status === 'ENABLED'),
    /** 列表列字段（启用 + showInList，按 sortNo） */
    listFieldDefs: state => state.fieldDefs
      .filter(d => d.status === 'ENABLED' && d.showInList && d.fieldType !== 'ATTACHMENT')
      .sort((a, b) => a.sortNo - b.sortNo),
    /** 表单字段（启用 + showInForm，按 sortNo） */
    formFieldDefs: state => state.fieldDefs
      .filter(d => d.status === 'ENABLED' && d.showInForm)
      .sort((a, b) => a.sortNo - b.sortNo),
    /** 详情字段（启用 + showInDetail，按 sortNo） */
    detailFieldDefs: state => state.fieldDefs
      .filter(d => d.status === 'ENABLED' && d.showInDetail)
      .sort((a, b) => a.sortNo - b.sortNo),
    /** 筛选项字段（启用 + isFilterable） */
    filterFieldDefs: state => state.fieldDefs
      .filter(d => d.status === 'ENABLED' && d.isFilterable)
      .sort((a, b) => a.sortNo - b.sortNo),
    /** 附件类字段（材料类别槽位） */
    attachmentFieldDefs: state => state.fieldDefs
      .filter(d => d.status === 'ENABLED' && d.fieldType === 'ATTACHMENT')
      .sort((a, b) => a.sortNo - b.sortNo),
    /** a-tree 结构 */
    treeData: state => resultCategoryService.toTreeData(state.tree),
    /** 当前分类对象 */
    currentCategory: state => {
      if (!state.selectedCategoryId) return null
      return state.flat.find(c => String(c.id) === String(state.selectedCategoryId)) || null
    }
  },

  actions: {
    /** 加载种类树 */
    async loadTree(force) {
      this.treeLoading = true
      this.treeError = ''
      try {
        this.tree = await resultCategoryService.getTree()
        this.flat = await resultCategoryService.getList()
      } catch (e) {
        this.treeError = (e && e.message) || '种类加载失败'
      } finally {
        this.treeLoading = false
      }
    },

    /** 选择分类（null = 全部成果） */
    setSelectedCategory(id) {
      this.selectedCategoryId = id == null ? null : id
    },

    /**
     * 加载当前分类的字段定义 + 选项映射
     * @param {number|string} categoryId
     */
    async loadFieldDefs(categoryId) {
      const cid = categoryId == null ? this.selectedCategoryId : categoryId
      if (cid == null) {
        this.fieldDefs = []
        this.optionsMap = {}
        return
      }
      this.fieldDefsLoading = true
      try {
        this.fieldDefs = await resultFieldDefService.listByCategory(cid)
        await this._loadOptions()
      } catch (e) {
        this.fieldDefs = []
        this.optionsMap = {}
      } finally {
        this.fieldDefsLoading = false
      }
    },

    /** 加载所有选项来源（STATIC 静态枚举 / DICT 字典），组装 optionsMap */
    async _loadOptions() {
      const map = {}
      const tasks = this.fieldDefs.map(async def => {
        if (def.fieldType !== 'SELECT' && def.fieldType !== 'MULTI_SELECT') return
        try {
          if (def.optionsSource === 'STATIC' && def.id) {
            const opts = await resultFieldDefService.listOptions(def.id)
            map[def.fieldKey] = opts.map(o => ({
              value: o.optionValue != null ? o.optionValue : o.value,
              label: o.optionLabel != null ? o.optionLabel : o.label
            }))
          } else if (def.optionsSource === 'DICT' && def.dictCode) {
            map[def.fieldKey] = await resultDictService.items(def.dictCode)
          } else if (Array.isArray(def.options) && def.options.length) {
            map[def.fieldKey] = def.options
          }
        } catch (e) {
          map[def.fieldKey] = []
        }
      })
      await Promise.all(tasks)
      this.optionsMap = map
    },

    /** 取某字段的选项 */
    optionsOf(fieldKey) {
      return this.optionsMap[fieldKey] || []
    },

    /** 清空字段定义（切换分类时） */
    resetFields() {
      this.fieldDefs = []
      this.optionsMap = {}
    }
  }
})

export default useCategoryStore
