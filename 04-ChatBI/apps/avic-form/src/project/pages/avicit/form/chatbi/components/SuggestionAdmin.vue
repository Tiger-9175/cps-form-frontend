<template>
  <div class="suggestion-admin">
    <div class="admin-head">
      <div class="admin-desc">
        预设问法：用户端<strong>聊天欢迎页</strong>与<strong>数据集面板"试试这些问题"</strong>的预设词，
        由此处统一维护，保存后刷新用户端页面即生效。停用项不再展示但不删除。
      </div>
      <a-button type="primary" icon="plus" @click="openCreate">新建预设问法</a-button>
    </div>

    <a-table
      :columns="columns"
      :data-source="suggestions"
      :loading="loading"
      row-key="id"
      :pagination="false"
      size="middle"
    >
      <template slot="content" slot-scope="text">
        <span class="content-cell">{{ text }}</span>
      </template>
      <template slot="position" slot-scope="text">
        <a-tag :color="text === 'CHAT' ? 'geekblue' : 'purple'">
          {{ text === 'CHAT' ? '聊天欢迎页' : '数据集面板' }}
        </a-tag>
      </template>
      <template slot="enabled" slot-scope="text, record">
        <a-switch
          :checked="record.enabled === 1"
          size="small"
          @click="toggle(record)"
        />
      </template>
      <template slot="action" slot-scope="text, record">
        <a class="op-link" @click="openEdit(record)">编辑</a>
        <a-divider type="vertical" />
        <a class="op-link danger" @click="remove(record)">删除</a>
      </template>
    </a-table>

    <!-- 新建/编辑弹窗 -->
    <a-modal
      :title="editing ? '编辑预设问法' : '新建预设问法'"
      :visible="modalVisible"
      :confirm-loading="saving"
      @ok="save"
      @cancel="modalVisible = false"
    >
      <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <a-form-item label="问法内容" required>
          <a-input
            v-model="form.content"
            placeholder="如：各车间刚性计划完成情况"
            :maxlength="200"
            @pressEnter="save"
          />
        </a-form-item>
        <a-form-item label="展示位置" required>
          <a-radio-group v-model="form.position">
            <a-radio value="CHAT">聊天欢迎页</a-radio>
            <a-radio value="SCHEMA">数据集面板</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="排序号">
          <a-input-number v-model="form.sortNo" :min="0" :max="999" style="width: 120px" />
          <span class="sort-tip">数字越小越靠前</span>
        </a-form-item>
        <a-form-item label="是否启用">
          <a-switch v-model="form.enabledBool" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { fetchSuggestions, saveSuggestion, deleteSuggestion } from '../data/chatbiMetaService'

export default {
  name: 'SuggestionAdmin',
  data() {
    return {
      loading: false,
      saving: false,
      suggestions: [],
      modalVisible: false,
      editing: false,
      form: this.emptyForm(),
      columns: [
        { title: '预设问法', dataIndex: 'content', key: 'content', scopedSlots: { customRender: 'content' } },
        { title: '展示位置', dataIndex: 'position', key: 'position', width: 120, scopedSlots: { customRender: 'position' } },
        { title: '排序', dataIndex: 'sortNo', key: 'sortNo', width: 80 },
        { title: '启用', dataIndex: 'enabled', key: 'enabled', width: 80, scopedSlots: { customRender: 'enabled' } },
        { title: '操作', key: 'action', width: 130, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    emptyForm() {
      return { content: '', position: 'CHAT', sortNo: 0, enabled: 1, enabledBool: true }
    },
    async load() {
      this.loading = true
      try {
        this.suggestions = await fetchSuggestions()
      } catch (e) {
        this.$message.error('预设问法加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    openCreate() {
      this.editing = false
      this.form = this.emptyForm()
      this.modalVisible = true
    },
    openEdit(record) {
      this.editing = true
      this.form = { ...record, enabledBool: record.enabled === 1 }
      this.modalVisible = true
    },
    async save() {
      if (!this.form.content.trim()) {
        this.$message.warning('问法内容必填')
        return
      }
      this.saving = true
      const payload = {
        id: this.editing ? this.form.id : null,
        content: this.form.content,
        position: this.form.position,
        sortNo: this.form.sortNo,
        enabled: this.form.enabledBool ? 1 : 0
      }
      try {
        await saveSuggestion(payload)
        this.$message.success('预设问法已保存，用户端刷新页面即生效')
        this.modalVisible = false
        this.load()
      } catch (e) {
        this.$message.error('保存失败: ' + e.message)
      } finally {
        this.saving = false
      }
    },
    async toggle(record) {
      try {
        await saveSuggestion({
          id: record.id,
          content: record.content,
          position: record.position,
          sortNo: record.sortNo,
          enabled: record.enabled === 1 ? 0 : 1
        })
        this.load()
      } catch (e) {
        this.$message.error('操作失败: ' + e.message)
      }
    },
    remove(record) {
      this.$confirm({
        title: `确认删除预设问法「${record.content}」？`,
        content: '删除后用户端不再展示该预设词。',
        okText: '删除',
        okType: 'danger',
        onOk: async () => {
          try {
            await deleteSuggestion(record.id)
            this.$message.success('已删除')
            this.load()
          } catch (e) {
            this.$message.error('删除失败: ' + e.message)
          }
        }
      })
    }
  }
}
</script>

<style scoped>
.admin-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 4px 4px 14px;
}

.admin-desc {
  font-size: 12.5px;
  color: #6b7280;
  line-height: 1.7;
  max-width: 720px;
}

.content-cell {
  font-weight: 500;
  color: #1f2937;
}

.sort-tip {
  margin-left: 10px;
  font-size: 12px;
  color: #9ca3af;
}

.op-link {
  font-size: 12.5px;
}

.op-link.danger {
  color: #ef4444;
}
</style>
