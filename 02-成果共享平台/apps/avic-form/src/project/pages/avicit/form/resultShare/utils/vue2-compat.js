/**
 * Vue 2.7 + ant-design-vue 1.x 兼容性补丁
 *
 * 问题根因：
 *   Vue 2.7 将 nextTick 改为命名导出（export { nextTick }），
 *   不再默认挂载到 Vue 构造函数的静态属性上。
 *   ant-design-vue 1.7.8 内部大量通过 Vue.nextTick 调用，
 *   导致 TypeError: (void 0) is not a function nextTick。
 *
 * 修复要求：
 *   本文件必须在 import Antd from 'ant-design-vue' 之前导入，
 *   因为 ES 模块的 import 是提升执行的，antd 在被 import 时
 *   就会读取 Vue.nextTick 并缓存。
 */
import Vue from 'vue'
import { nextTick } from 'vue'

// 1. 挂载到 Vue 构造函数静态属性（ant-design-vue 1.x 通过此路径调用）
Vue.nextTick = nextTick

// 2. 确保原型链上的 $nextTick 也正确（某些组件通过 this.$nextTick 调用）
if (!Vue.prototype.$nextTick) {
  Vue.prototype.$nextTick = function (fn) {
    return nextTick.call(this, fn, this)
  }
}

export default Vue
