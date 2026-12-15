/**
 * 数据标注平台 V2 请求封装。
 *
 * baseURL = /api/form/dp
 * 请求头 X-User-Id / X-User-Name（encodeURIComponent）+ X-Platform
 */
import axios from 'axios'
import { message } from 'ant-design-vue'
import { getUserId, getUserName, getPlatform } from '../utils/dpContext'

const service = axios.create({
  baseURL: '/api/form/dp',
  timeout: 30000
})

service.interceptors.request.use(
  config => {
    const userId = getUserId()
    const userName = getUserName()
    if (userId) {
      config.headers['X-User-Id'] = encodeURIComponent(userId)
    }
    if (userName) {
      config.headers['X-User-Name'] = encodeURIComponent(userName)
    }
    config.headers['X-Platform'] = getPlatform()
    return config
  },
  error => Promise.reject(error)
)

service.interceptors.response.use(
  response => {
    const res = response.data
    if (res && res.success === false) {
      message.error(res.message || '请求失败')
      return Promise.reject(res)
    }
    return res
  },
  error => {
    const status = error.response && error.response.status
    const data = error.response && error.response.data
    let msg
    if (status === 401) {
      msg = (data && data.message) || '登录状态已失效'
    } else if (status === 404) {
      msg = '接口不存在（404）'
    } else if (status >= 500) {
      msg = (data && data.message) || '服务异常，请稍后重试'
    } else {
      msg = (data && data.message) || error.message || '网络异常'
    }
    message.error(msg)
    return Promise.reject(error)
  }
)

export function get(url, params) {
  return service.get(url, { params })
}

export function post(url, data) {
  return service.post(url, data)
}

export function put(url, data) {
  return service.put(url, data)
}

export function del(url, params) {
  return service.delete(url, { params })
}

export function upload(file) {
  const form = new FormData()
  form.append('file', file)
  return service.post('/file/upload', form, { timeout: 120000 })
}

export function uploadDatasetFiles(datasetId, files) {
  const form = new FormData()
  files.forEach(file => form.append('files', file))
  return service.post(`/datasets/${datasetId}/items/upload`, form, { timeout: 300000 })
}

export default { get, post, put, delete: del, upload, uploadDatasetFiles }
