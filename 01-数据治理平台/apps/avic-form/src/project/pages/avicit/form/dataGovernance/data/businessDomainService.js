/**
 * 业务域统一数据服务（V3.4：添加 ownerUser→owner 字段标准化）
 *
 * 核心职责：作为业务域树、域详情、域增删改的唯一数据来源
 * 供 DataCatalogView、BusinessDomainView、TableMetaManageView 共享使用
 *
 * 2026-09-01：已彻底移除 mock 数据源（MOCK_TREE / getMockTree / getMockList）。
 *   原先接口异常时页面会静默回退到硬编码的 11 个假业务域，导致展示内容与 Oracle 中
 *   真实业务域不一致且无法察觉。现所有数据一律来自 /business-domain/* 真实接口，
 *   接口异常时由各页面置空并报错，不再用假数据兜底。
 */

import { get, post, put, del } from '../utils/request'
import { cacheGet, invalidateCache } from '../utils/cacheUtils'

const API_URL = '/business-domain/'
const STORE = 'businessDomain'
const TTL = 10 * 60 * 1000 // 10分钟TTL（业务域树不常变）

export default {
  /**
   * 获取业务域树形结构（带缓存），自动标准化 ownerUser → owner
   * @returns {Promise<Array<Object>>} 业务域树
   */
  async getTree() {
    return cacheGet(STORE, 'tree', async () => {
      const res = await get(API_URL + 'tree')
      const list = res.data || []
      return list.map(d => this._normalize(d))
    }, TTL)
  },

  /**
   * 获取业务域列表（扁平，用于下拉选项）（带缓存）
   * @returns {Promise<Array<Object>>} 业务域列表
   */
  async getList() {
    return cacheGet(STORE, 'list', async () => {
      const res = await get(API_URL + 'list')
      const list = res.data || []
      return list.map(d => this._normalize(d))
    }, TTL)
  },

  /**
   * 获取业务域详情（含子域），自动标准化 ownerUser → owner
   * @param {string|number} id - 业务域ID
   * @returns {Promise<Object>} 业务域详情
   */
  async getDetail(id) {
    const res = await get(API_URL + id)
    const data = res.data || {}
    return this._normalize(data)
  },

  /**
   * 新增业务域（自动清除缓存）
   * @param {Object} data - 业务域数据
   * @returns {Promise<Object>} 接口响应
   */
  async create(data) {
    const result = await post(API_URL, this._toBackend(data))
    invalidateCache(STORE)
    return result
  },

  /**
   * 更新业务域（自动清除缓存）
   * @param {string|number} id - 业务域ID
   * @param {Object} data - 业务域数据
   * @returns {Promise<Object>} 接口响应
   */
  async update(id, data) {
    const result = await put(API_URL + id, this._toBackend(data))
    invalidateCache(STORE)
    return result
  },

  /**
   * 删除业务域（自动清除缓存）
   * @param {string|number} id - 业务域ID
   * @returns {Promise<Object>} 接口响应
   */
  async delete(id) {
    const result = await del(API_URL + id)
    invalidateCache(STORE)
    return result
  },

  /**
   * 获取业务域节点类型与轨道类型配置
   * @returns {Promise<Object>} { nodeTypes: [], trackTypes: [] }
   */
  async getConfig() {
    const res = await get(API_URL + 'config')
    return res.data || { nodeTypes: [], trackTypes: [] }
  },

  /**
   * 递归展平业务域树为扁平列表（用于下拉框选项）
   * 子节点以「父级 / 子级」格式显示层级关系
   * @param {Array} nodes - 树节点
   * @param {string} prefix - 路径前缀
   * @returns {Array<Object>} 扁平节点列表
   */
  _flattenTree(nodes, prefix = '') {
    let result = []
    nodes.forEach(n => {
      const label = prefix ? `${prefix} / ${n.name}` : n.name
      result.push({ id: n.id, name: label, code: n.code, nodeType: n.nodeType })
      if (n.children && n.children.length) {
        result = result.concat(this._flattenTree(n.children, label))
      }
    })
    return result
  },

  /**
   * 将业务域树转换为 Ant Design TreeSelect 需要的 treeData 结构
   * 节点映射：name→title, id→value/key, children 递归
   * @param {Array} nodes - 业务域树（已 _normalize，含 name/children）
   * @returns {Array<{title, value, key, children}>}
   */
  toTreeSelect(nodes) {
    return (nodes || []).map(n => ({
      title: n.name,
      value: n.id,
      key: n.id,
      children: (n.children && n.children.length) ? this.toTreeSelect(n.children) : undefined
    }))
  },

  /**
   * 业务域树 → Ant Design `a-tree` 的 treeData（统一映射，各页面不再各写一份）
   * 映射规则：id→key、name→title，其余字段（nodeType/trackType/code…）原样保留，
   * 并统一挂 `scopedSlots.title`，供各页面自定义节点标题。
   *
   * @param {Array} nodes - 业务域树（getTree 返回，已 _normalize）
   * @returns {Array<Object>} a-tree treeData
   */
  toTreeData(nodes) {
    return (nodes || []).map(n => ({
      ...n,
      key: n.id,
      title: n.name,
      scopedSlots: { title: 'title' },
      children: (n.children && n.children.length) ? this.toTreeData(n.children) : []
    }))
  },

  /**
   * 业务域树 → id→名称 映射（递归覆盖全部层级，用于按域分组/名称回显）
   *
   * @param {Array} nodes - 业务域树
   * @param {Object} [map] - 复用的累积对象（递归用）
   * @returns {Object} { [id]: name }
   */
  /**
   * 业务域树 → 全路径名称列表（如「生产制造域 / 质量管控 / 检验」）
   *
   * <p>指标列表、指标口径等页面按“域名称”而非 ID 存值，需要扁平化的路径名列表。</p>
   *
   * @param {Array} nodes - 业务域树
   * @param {string} [prefix] - 递归时的前缀
   * @returns {string[]} 全路径名称列表
   */
  flattenNames(nodes, prefix) {
    const result = []
    ;(nodes || []).forEach(n => {
      const label = prefix ? prefix + ' / ' + n.name : n.name
      result.push(label)
      if (n.children && n.children.length) {
        Array.prototype.push.apply(result, this.flattenNames(n.children, label))
      }
    })
    return result
  },

  buildNameMap(nodes, map) {
    const result = map || {}
    ;(nodes || []).forEach(n => {
      result[n.id] = n.name
      if (n.children && n.children.length) {
        this.buildNameMap(n.children, result)
      }
    })
    return result
  },

  /**
   * 前端字段 → 后端字段（写入方向）
   * 前端内部使用 code/name/owner，后端 DTO 期望 domainCode/domainName/ownerUser
   * @param {Object} data - 前端业务域对象
   * @returns {Object} 后端可识别的业务域对象
   */
  _toBackend(data) {
    if (!data) return data
    const d = { ...data }
    if (d.domainCode === undefined && d.code !== undefined) {
      d.domainCode = d.code
    }
    if (d.domainName === undefined && d.name !== undefined) {
      d.domainName = d.name
    }
    if (d.ownerUser === undefined && d.owner !== undefined) {
      d.ownerUser = d.owner
    }
    return d
  },

  /**
   * 标准化后端字段：ownerUser → owner，并递归处理子节点
   * V3.4 新增：支持权限继承查找 OWNER_USER
   * @param {Object} domain - 业务域对象
   * @returns {Object} 标准化后的业务域对象
   */
  _normalize(domain) {
    if (!domain) return domain
    const d = { ...domain }
    // 字段名标准化：domainName→name, domainCode→code, ownerUser→owner
    if (d.domainName !== undefined && !d.name) {
      d.name = d.domainName
    }
    if (d.domainCode !== undefined && !d.code) {
      d.code = d.domainCode
    }
    if (d.ownerUser !== undefined && !d.owner) {
      d.owner = d.ownerUser
    }
    if (d.children && d.children.length) {
      d.children = d.children.map(child => this._normalize(child))
    }
    return d
  }
}
