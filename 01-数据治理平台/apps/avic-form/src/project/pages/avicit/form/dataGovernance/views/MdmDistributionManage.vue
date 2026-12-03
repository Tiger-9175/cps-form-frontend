<template>
  <div class="mdm-distribution">
    <!-- 说明条 -->
    <a-alert type="info" show-icon class="dist-tip">
      <template slot="message">
        主数据对外提供两种方式：<b>开放接口</b>（供系统间实时调用）与
        <b>CSV 导出</b>（供人工取数）。不包含定时推送。<br />
        仅<b>启用</b>状态的数据架构对外提供接口；停用后接口立即失效，需重新启用才可访问。
      </template>
    </a-alert>

    <!-- 各域的开放接口 -->
    <a-card :bordered="false" size="small" class="dist-card" title="开放接口">
      <template slot="extra">
        <a-button size="small" icon="reload" :loading="loading" @click="loadAll">刷新</a-button>
      </template>
      <a-table
        :columns="domainColumns"
        :data-source="domains"
        :loading="loading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template slot="apiCell" slot-scope="text, record">
          <!-- 2026-11-24：停用域不再提供可用地址。
               与后端 MdmOpenApiController#isDomainOpen 口径一致，
               后端会直接拒绝请求，前端也不该把它当成可用接口展示。 -->
          <span v-if="isDomainOpen(record)" class="dist-api">{{ apiUrlOf(record) }}</span>
          <span v-else class="dist-api-off">
            <a-icon type="stop" /> 已停用，开放接口已关闭
          </span>
        </template>
        <template slot="actions" slot-scope="text, record">
          <template v-if="isDomainOpen(record)">
            <a @click="copyApi(record)">复制地址</a>
            <a-divider type="vertical" />
            <a @click="copyCurl(record)">复制 curl</a>
            <a-divider type="vertical" />
            <a @click="exportCsv(record)">导出 CSV</a>
            <a-divider type="vertical" />
            <a :href="apiUrlOf(record)" target="_blank" rel="noopener">打开</a>
          </template>
          <span v-else class="dist-hint">如需对外开放，请先在「主数据管理」启用该架构</span>
        </template>
      </a-table>
      <a-empty v-if="!loading && !domains.length" description="暂无主数据域" />
    </a-card>

    <!-- 分发配置（历史配置，保留只读展示） -->
    <a-card :bordered="false" size="small" class="dist-card" title="分发配置">
      <template slot="extra">
        <span class="dist-hint">当前不做自动推送，此处仅展示已存在的配置</span>
      </template>
      <a-table
        :columns="configColumns"
        :data-source="configs"
        :loading="configLoading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template slot="typeCell" slot-scope="text">
          <a-tag :color="typeColor(text)">{{ typeText(text) }}</a-tag>
        </template>
        <template slot="enabledCell" slot-scope="text">
          <a-tag :color="Number(text) === 0 ? '' : 'green'">
            {{ Number(text) === 0 ? '停用' : '启用' }}
          </a-tag>
        </template>
      </a-table>
      <a-empty v-if="!configLoading && !configs.length" description="暂无分发配置" />
    </a-card>

    <!-- curl 预览弹窗 -->
    <a-modal
      :visible="curlVisible"
      title="调用示例"
      :footer="null"
      width="720px"
      :style="{ top: '40px' }"
      @cancel="curlVisible = false"
    >
      <a-textarea :value="curlText" :rows="6" readonly />
      <div class="dist-hint" style="margin-top: 8px">
        直接用浏览器或 curl 访问即可得到 JSON；如需鉴权，后续接入 API Key。
      </div>
    </a-modal>
  </div>
</template>

<script>
import { get } from '../utils/request'

export default {
  name: 'MdmDistributionManage',
  data() {
    return {
      domains: [],
      loading: false,
      configs: [],
      configLoading: false,
      curlVisible: false,
      curlText: ''
    }
  },
  computed: {
    domainColumns() {
      return [
        { title: '域编码', dataIndex: 'domainCode', key: 'domainCode', width: 160 },
        { title: '域名称', dataIndex: 'domainName', key: 'domainName', width: 200 },
        {
          // 2026-12-03：该域当前对外提供的映射版次。
          // 开放接口地址是固定的，版次通过 ?mappingVersion=N 指定；
          // 这里标出当前版，便于消费方知道「默认拿到的是哪一版的数据」。
          title: '映射版次',
          dataIndex: 'mappingVersion',
          key: 'mappingVersion',
          width: 100,
          customRender: (t) => (t === null || t === undefined ? '未采集' : 'V' + t)
        },
        {
          title: '开放接口地址',
          key: 'api',
          scopedSlots: { customRender: 'apiCell' }
        },
        { title: '操作', key: 'actions', width: 300, scopedSlots: { customRender: 'actions' } }
      ]
    },
    configColumns() {
      return [
        { title: '配置名称', dataIndex: 'configName', key: 'configName', width: 200 },
        {
          title: '目标类型',
          dataIndex: 'targetType',
          key: 'targetType',
          width: 110,
          scopedSlots: { customRender: 'typeCell' }
        },
        { title: '目标地址', dataIndex: 'targetUrl', key: 'targetUrl' },
        {
          title: '状态',
          dataIndex: 'enabled',
          key: 'enabled',
          width: 90,
          scopedSlots: { customRender: 'enabledCell' }
        }
      ]
    }
  },
  mounted() {
    this.loadAll()
  },
  methods: {
    async loadAll() {
      await Promise.all([this.loadDomains(), this.loadConfigs()])
    },
    async loadDomains() {
      this.loading = true
      try {
        const res = await get('/mdm/domains')
        const list = (res && res.data) || []
        // 2026-12-03：补充映射版次。
        // MAPPING_VERSION 在采集视图上（DG_MDM_SOURCE_VIEW），域对象本身没有这个字段，
        // 所以再取一次视图列表，按 domainId 挂到域上，供列表展示「当前开放的是第几版」。
        try {
          const vr = await get('/mdm/source-views')
          const map = {}
          ;((vr && vr.data) || []).forEach(v => {
            map[v.domainId] = v.mappingVersion
          })
          list.forEach(d => {
            d.mappingVersion = map[d.id]
          })
        } catch (e) {
          // 取版次失败不影响主列表展示
        }
        this.domains = list
      } catch (e) {
        this.domains = []
      } finally {
        this.loading = false
      }
    },
    async loadConfigs() {
      this.configLoading = true
      try {
        const res = await get('/mdm/dist-configs')
        this.configs = (res && res.data) || []
      } catch (e) {
        this.configs = []
      } finally {
        this.configLoading = false
      }
    },
    /**
     * 域是否对外开放（2026-11-24）。
     *
     * <p>口径与后端 {@code MdmOpenApiController#isDomainOpen} 保持一致：
     * 只有 {@code STATUS = 'ENABLED'} 才提供可用地址；为兼容早期造数脚本写入的
     * {@code 'ACTIVE'}，该值也视为启用。</p>
     *
     * <p>空值按启用处理 —— {@code DG_MDM_DOMAIN.STATUS} 的数据库默认值就是
     * {@code 'ENABLED'}，历史数据未显式赋值时不应被误判为停用。</p>
     *
     * <p>停用域仍然列在表里（便于管理员发现并去启用），只是不给地址、不给操作。</p>
     */
    isDomainOpen(record) {
      const st = record && (record.status !== undefined ? record.status : record.STATUS)
      if (st === null || st === undefined || String(st).trim() === '') {
        return true
      }
      const v = String(st).trim().toUpperCase()
      return v === 'ENABLED' || v === 'ACTIVE'
    },
    /** 开放接口地址（同源相对路径，前端可直接拼当前域名） */
    apiUrlOf(record) {
      const code = record.domainCode || record.DOMAIN_CODE || ''
      return '/api/form/mdm/open/domains/' + code + '/records?pageNum=1&pageSize=20'
    },
    async copyApi(record) {
      const url = window.location.origin + this.apiUrlOf(record)
      await this.copyText(url)
    },
    async copyCurl(record) {
      const url = window.location.origin + this.apiUrlOf(record)
      this.curlText = 'curl -H "Accept: application/json" "' + url + '"'
      this.curlVisible = true
    },
    async copyText(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text)
        } else {
          const ta = document.createElement('textarea')
          ta.value = text
          document.body.appendChild(ta)
          ta.select()
          document.execCommand('copy')
          document.body.removeChild(ta)
        }
        this.$message.success('已复制')
      } catch (e) {
        this.$message.warning('复制失败，请手动选择：' + text)
      }
    },
    /** 导出该域记录为 CSV（浏览器直接下载） */
    exportCsv(record) {
      const id = record.id || record.ID
      const a = document.createElement('a')
      a.href = '/api/form/mdm/records/export-file?domainId=' + id
      a.download = 'mdm_' + (record.domainCode || 'records') + '.csv'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    },
    typeText(t) {
      if (!t) return '未设置'
      const v = String(t).toUpperCase()
      if (v === 'REST') return 'REST'
      if (v === 'DB') return '数据库'
      if (v === 'FILE') return '文件'
      if (v === 'KAFKA') return 'Kafka'
      return t
    },
    typeColor(t) {
      const v = String(t || '').toUpperCase()
      if (v === 'REST') return 'blue'
      if (v === 'DB') return 'purple'
      if (v === 'FILE') return 'orange'
      if (v === 'KAFKA') return 'cyan'
      return ''
    }
  }
}
</script>

<style lang="less" scoped>
@import './mdm-table.less';

.mdm-distribution {
  padding: 12px 16px 24px;
  background: #f5f7fa;
  min-height: 100%;
}
.dist-tip {
  margin-bottom: 12px;
}
.dist-card {
  background: #fff;
  border-radius: 6px;
  margin-bottom: 12px;
}
.dist-api {
  font-family: monospace;
  font-size: 12px;
  color: #1890ff;
  word-break: break-all;
}
/* 停用域：不给地址，用中性灰文字提示，避免和可用接口混淆 */
.dist-api-off {
  font-size: 12px;
  color: #bfbfbf;
  .anticon {
    margin-right: 4px;
  }
}
.dist-hint {
  font-size: 12px;
  color: #bfbfbf;
}
</style>
