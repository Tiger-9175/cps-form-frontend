/**
 * Ant Design Vue 兼容的 $prompt 方法
 * 替代 Element UI 的 this.$prompt，使用 Modal.confirm + input VNode 实现输入对话框
 *
 * 用法：import { showPrompt } from '../utils/antd-prompt'
 *       showPrompt(this, '提示消息', '标题', { inputPlaceholder: '...', inputValidator: (val) => true })
 *       .then(({ value }) => { ... })
 *       .catch(() => {})
 */

/**
 * 显示输入对话框（兼容 Element UI $prompt 的调用方式）
 * @param {Vue} vm - Vue 实例（用于访问 $createElement 和 $message）
 * @param {string} message - 提示消息
 * @param {string} title - 对话框标题
 * @param {Object} options - 选项
 * @param {string} [options.confirmButtonText='确定'] - 确认按钮文本
 * @param {string} [options.cancelButtonText='取消'] - 取消按钮文本
 * @param {string} [options.inputPlaceholder=''] - 输入框占位文本
 * @param {Function} [options.inputValidator] - 输入验证函数，返回 true 或错误消息字符串
 * @returns {Promise<{value: string}>} 返回 Promise，resolve 时传入 { value }，cancel 时 reject
 */
export function showPrompt(vm, message, title, options = {}) {
  return new Promise((resolve, reject) => {
    let inputValue = ''
    const h = vm.$createElement

    vm.$confirm({
      title: title || '请输入',
      content: h('div', { style: 'padding-top: 4px;' }, [
        h('p', { style: 'margin-bottom: 8px; color: #595959; font-size: 13px;' }, message || ''),
        h('input', {
          attrs: {
            type: 'text',
            placeholder: options.inputPlaceholder || ''
          },
          style: 'width: 100%; padding: 4px 11px; height: 32px; font-size: 14px; border: 1px solid #d9d9d9; border-radius: 4px; outline: none; transition: border-color 0.3s;',
          on: {
            input: (e) => {
              inputValue = e.target.value
            },
            focus: (e) => {
              e.target.style.borderColor = '#4361EE'
            },
            blur: (e) => {
              e.target.style.borderColor = '#d9d9d9'
            }
          }
        })
      ]),
      okText: options.confirmButtonText || '确定',
      cancelText: options.cancelButtonText || '取消',
      onOk: () => {
        if (options.inputValidator) {
          const result = options.inputValidator(inputValue)
          if (result !== true) {
            vm.$message.warning(result)
            return Promise.reject(new Error(result))
          }
        }
        resolve({ value: inputValue })
      },
      onCancel: () => {
        reject(new Error('cancel'))
      }
    })
  })
}
