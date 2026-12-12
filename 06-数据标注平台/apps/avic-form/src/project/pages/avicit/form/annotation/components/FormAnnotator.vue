<!--
  表单字段抽取标注器：左侧/上方为文档解析结果，按模板字段核对与修正。
  模板字段兼容两种写法：
    · 通用模板：{ key, name, type, options, default }
    · 外场反馈单：{ code, name, type, section, required, valueCell }
-->
<template>
  <div class="fa-root">
    <div v-if="!readonly" class="fa-toolbar">
      <a-button size="small" icon="file-search" :loading="parsing" @click="extract">从文档提取</a-button>
      <span class="fa-tip">{{ parseInfo || '按字段核对文档内容，缺失或错误可直接修正' }}</span>
    </div>

    <div v-for="group in groups" :key="group.name" class="fa-section">
      <div class="fa-section-title">{{ group.name }}</div>
      <div class="fa-grid">
        <div v-for="f in group.fields" :key="fieldKey(f)" class="fa-field">
          <div class="fa-label">
            {{ f.name || fieldKey(f) }}
            <span v-if="f.required" class="fa-req">*</span>
            <span v-if="f.valueCell" class="fa-cell an-mono">{{ f.valueCell }}</span>
          </div>

          <a-select
            v-if="isSelect(f)"
            :value="valueOf(f)"
            :disabled="readonly"
            allow-clear
            size="small"
            @change="v => set(f, v)"
          >
            <a-select-option v-for="o in optionsOf(f)" :key="o" :value="o">{{ o }}</a-select-option>
          </a-select>

          <a-select
            v-else-if="f.type === 'multi_enum'"
            mode="multiple"
            :value="arrayOf(f)"
            :disabled="readonly"
            allow-clear
            size="small"
            @change="v => set(f, v)"
          >
            <a-select-option v-for="o in optionsOf(f)" :key="o" :value="o">{{ o }}</a-select-option>
          </a-select>

          <a-input-number
            v-else-if="f.type === 'integer' || f.type === 'number'"
            :value="valueOf(f)"
            :disabled="readonly"
            size="small"
            style="width: 100%"
            @change="v => set(f, v)"
          />

          <a-textarea
            v-else-if="f.type === 'text'"
            :value="valueOf(f)"
            :disabled="readonly"
            :rows="2"
            @change="e => set(f, e.target.value)"
          />

          <a-input
            v-else
            :value="valueOf(f)"
            :disabled="readonly"
            size="small"
            @change="e => set(f, e.target.value)"
          />
        </div>
      </div>
    </div>

    <a-empty v-if="!groups.length" description="模板未配置字段" />
  </div>
</template>

<script>
import annotationService from '../data/annotationService'

export default {
  name: 'FormAnnotator',
  props: {
    schema: { type: Object, default: () => ({ fields: [] }) },
    value: { type: Object, default: () => ({}) },
    readonly: { type: Boolean, default: false },
    itemId: { type: [Number, String], default: null }
  },
  data() {
    return {
      local: {},
      parsing: false,
      parseInfo: ''
    }
  },
  computed: {
    groups() {
      const map = {}
      const order = []
      ;(this.schema.fields || []).forEach(f => {
        const section = f.section || '基本信息'
        if (!map[section]) {
          map[section] = []
          order.push(section)
        }
        map[section].push(f)
      })
      return order.map(name => ({ name, fields: map[name] }))
    }
  },
  watch: {
    value: {
      immediate: true,
      deep: true,
      handler(val) {
        this.local = this.normalize(val)
      }
    }
  },
  methods: {
    fieldKey(f) {
      return f.code || f.key || ''
    },
    normalize(value) {
      const out = Object.assign({}, value || {})
      ;(this.schema.fields || []).forEach(f => {
        const key = this.fieldKey(f)
        if (!key) return
        if (f.type === 'multi_enum' && typeof out[key] === 'string') {
          out[key] = out[key].split(/[,，]/).map(s => s.trim()).filter(Boolean)
        }
      })
      return out
    },
    valueOf(f) {
      return this.local[this.fieldKey(f)]
    },
    arrayOf(f) {
      const v = this.valueOf(f)
      return Array.isArray(v) ? v : []
    },
    optionsOf(f) {
      if (Array.isArray(f.options)) return f.options
      if (f.type === 'boolean') return ['是', '否']
      return []
    },
    isSelect(f) {
      return (f.type === 'enum' || f.type === 'boolean') && this.optionsOf(f).length > 0
    },
    set(f, value) {
      if (this.readonly) return
      const key = this.fieldKey(f)
      if (!key) return
      this.local = Object.assign({}, this.local, { [key]: value })
      this.emit()
    },
    emit() {
      this.$emit('input', Object.assign({}, this.local))
    },
    extract() {
      if (!this.itemId) return
      this.parsing = true
      annotationService
        .docItem(this.itemId)
        .then(res => {
          const doc = res.data || {}
          if (doc.type === 'xlsx') {
            const sheet = (doc.sheets || [])[0]
            if (!sheet) {
              this.parseInfo = '未读取到工作表'
              return
            }
            let filled = 0
            ;(this.schema.fields || []).forEach(f => {
              const key = this.fieldKey(f)
              const ref = f.valueCell || f.labelCell
              if (!key || !ref) return
              const v = this.cellValue(sheet.rows, ref)
              if (v !== null && v !== undefined && String(v).trim() !== '') {
                this.local[key] = String(v).trim()
                filled++
              }
            })
            this.local = this.normalize(this.local)
            this.emit()
            this.parseInfo = `已从 ${doc.fileName || '文档'} 提取 ${filled} 个字段，请核对`
          } else if (doc.type === 'pdf') {
            this.parseInfo = 'PDF 已解析为文本，请对照原文核对字段'
          }
        })
        .catch(() => {
          this.parseInfo = '文档解析失败，请手工填写'
        })
        .finally(() => {
          this.parsing = false
        })
    },
    cellValue(rows, ref) {
      const m = /^([A-Za-z]+)(\d+)/.exec(String(ref))
      if (!m) return null
      const col = m[1].toUpperCase()
      const rowNo = Number(m[2])
      const hit = (rows || []).find(r => Number(r.r) === rowNo)
      return hit && hit.cells ? hit.cells[col] : null
    }
  }
}
</script>

<style scoped>
.fa-root {
  width: 100%;
}
.fa-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  margin-bottom: 12px;
  background: #fff;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.fa-tip {
  font-size: 12px;
  color: var(--an-muted);
}
.fa-section {
  margin-bottom: 16px;
}
.fa-section-title {
  margin-bottom: 8px;
  padding-left: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
  border-left: 3px solid #2563eb;
}
.fa-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
}
.fa-field {
  min-width: 0;
}
.fa-label {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
  font-size: 12px;
  color: var(--an-muted);
}
.fa-req {
  color: #dc2626;
}
.fa-cell {
  margin-left: auto;
  font-size: 11px;
  color: #94a3b8;
}
</style>
