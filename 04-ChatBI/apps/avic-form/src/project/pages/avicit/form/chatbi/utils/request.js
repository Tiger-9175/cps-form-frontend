/**
 * 智能问数 HTTP 封装（与 resultShare 同构）
 * - baseURL: /api/form（宿主代理首条规则 → cps-form :11004）
 * - 统一带 X-User-Id / X-User-Name / X-Dept-Id（URL 编码）
 * - 后端统一信封 {success,message,data,total,pageNum,pageSize}，此处不拆包
 */
import axios from 'axios'
import { message } from 'ant-design-vue'
import { currentUserId, currentUserName, currentDeptId } from './userContext'

const TIMEOUT = {
  LIGHT: 5000,
  NORMAL: 15000,
  HEAVY: 60000
}

const service = axios.create({
  baseURL: '/api/form',
  timeout: TIMEOUT.NORMAL
})

service.interceptors.request.use(
  config => {
    const uid = currentUserId()
    if (uid) {
      config.headers['X-User-Id'] = encodeURIComponent(uid)
    }
    const uname = currentUserName()
    if (uname) {
      config.headers['X-User-Name'] = encodeURIComponent(uname)
    }
    const dept = currentDeptId()
    if (dept) {
      config.headers['X-Dept-Id'] = encodeURIComponent(dept)
    }
    return config
  },
  error => Promise.reject(error)
)

service.interceptors.response.use(
  response => {
    const res = response.data
    if (res && (res.success === false || res.success === 0)) {
      res.__notified = true
      message.error(res.message || '请求失败')
      return Promise.reject(res)
    }
    return res
  },
  error => {
    const status = error.response && error.response.status
    const data = error.response && error.response.data
    let msg
    if (status === 404) {
      msg = (data && data.message) || '接口不存在（404）'
    } else if (status >= 500) {
      msg = (data && data.message) || '服务异常，请稍后重试'
    } else if (status === 400) {
      msg = (data && data.message) || '请求参数有误'
    } else {
      msg = (data && data.message) || error.message || '网络错误'
    }
    error.__notified = true
    message.error(msg)
    return Promise.reject(error)
  }
)

export function get(url, params, config) {
  return service.get(url, { params, ...(config || {}) })
}

export function post(url, data, config) {
  return service.post(url, data, config)
}

export function put(url, data) {
  return service.put(url, data)
}

export function del(url, params) {
  return service.delete(url, { params })
}

export { TIMEOUT }
export default { get, post, put, delete: del }
