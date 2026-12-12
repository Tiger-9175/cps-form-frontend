<template>
  <div class="an-page">
    <PageHead title="数据集管理" subtitle="上传图片/音频/视频或批量录入文本，作为任务发布的样本来源">
      <template #extra>
        <a-button type="primary" icon="plus" @click="openCreate">新建数据集</a-button>
      </template>
    </PageHead>

    <div class="an-toolbar">
      <div class="an-toolbar-left">
        <a-input-search v-model="filters.keyword" placeholder="数据集名称 / 编码" style="width: 220px" @search="reload" />
        <a-select v-model="filters.dataType" style="width: 130px" allow-clear placeholder="数据类型" @change="reload">
          <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
        </a-select>
        <a-select v-model="filters.status" style="width: 130px" allow-clear placeholder="状态" @change="reload">
          <a-select-option value="ENABLED">启用</a-select-option>
          <a-select-option value="DISABLED">停用</a-select-option>
        </a-select>
      </div>
      <div class="an-toolbar-right">
        <a-button icon="reload" @click="load">刷新</a-button>
      </div>
    </div>

    <div class="an-card ds-table">
      <a-table :columns="columns" :data-source="rows" :loading="loading" :pagination="false" row-key="id" size="middle">
        <div slot="name" slot-scope="text, record">
          <div class="ds-name">{{ record.datasetName }}</div>
          <div class="ds-code an-mono">{{ record.datasetCode }}</div>
        </div>
        <div slot="type" slot-scope="text, record">
          <a-tag :color="typeOf(record.dataType).color" class="ds-tag">
            <a-icon :type="typeOf(record.dataType).icon" /> {{ typeOf(record.dataType).name }}
          </a-tag>
          <span class="ds-storage">{{ record.storageType === 'TEXT' ? '文本录入' : '文件上传' }}</span>
        </div>
        <div slot="itemTotal" slot-scope="text">
          <b class="an-num">{{ text }}</b> <span class="an-muted">条</span>
        </div>
        <div slot="status" slot-scope="text">
          <a-tag :color="text === 'ENABLED' ? 'green' : 'default'">
            {{ text === 'ENABLED' ? '启用' : '停用' }}
          </a-tag>
        </div>
        <div slot="createTime" slot-scope="text">
          <span class="an-muted">{{ fmtDate(text) }}</span>
        </div>
        <div slot="action" slot-scope="text, record">
          <a @click="openItems(record)">样本管理</a>
          <a-divider type="vertical" />
          <a @click="openEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a-popconfirm title="删除后不可恢复，确认删除？" ok-text="删除" cancel-text="取消" @confirm="remove(record)">
            <a class="ds-danger">删除</a>
          </a-popconfirm>
        </div>
      </a-table>
      <div class="ds-pager">
        <a-pagination
          :current="pageNum"
          :page-size="pageSize"
          :total="total"
          show-less-items
          :show-total="total => '共 ' + total + ' 条'"
          @change="onPageChange"
        />
      </div>
    </div>

    <!-- 数据集编辑 -->
    <a-modal
      v-model="modalVisible"
      :title="form.id ? '编辑数据集' : '新建数据集'"
      :confirm-loading="saving"
      ok-text="保存"
      @ok="save"
    >
      <a-form layout="vertical" class="ds-form">
        <a-form-item label="数据集名称" required>
          <a-input v-model="form.datasetName" placeholder="如：城市道路场景集" />
        </a-form-item>
        <a-form-item label="数据集编码">
          <a-input v-model="form.datasetCode" placeholder="留空自动生成" :disabled="!!form.id" />
        </a-form-item>
        <a-form-item label="数据类型" required>
          <a-select v-model="form.dataType" :disabled="!!form.id">
            <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="状态">
          <a-radio-group v-model="form.status">
            <a-radio value="ENABLED">启用</a-radio>
            <a-radio value="DISABLED">停用</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="说明">
          <a-textarea v-model="form.description" :rows="2" placeholder="说明数据来源、适用场景等" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 样本抽屉 -->
    <a-drawer
      :visible="itemDrawer"
      :width="780"
      :title="currentDataset ? `样本管理 · ${currentDataset.datasetName}` : '样本管理'"
      :body-style="{ padding: '16px 20px 20px' }"
      @close="itemDrawer = false"
    >
      <div class="ds-item-toolbar">
        <div class="ds-item-toolbar-left">
          <a-input-search v-model="itemKeyword" placeholder="搜索样本" style="width: 200px" @search="loadItems" />
          <a-tag color="blue">{{ itemTotal }} 条样本</a-tag>
        </div>
        <div class="ds-item-toolbar-right">
          <a-button
            v-if="currentDataset && currentDataset.dataType === 'TEXT'"
            type="primary"
            icon="edit"
            @click="openTextModal"
          >批量录入文本</a-button>
          <a-button
            v-else
            type="primary"
            icon="upload"
            @click="openUploadModal"
          >上传文件</a-button>
        </div>
      </div>

      <a-table
        :columns="itemColumns"
        :data-source="items"
        :loading="itemLoading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <div slot="preview" slot-scope="text, record">
          <img
            v-if="record.fileUrl && record.dataType === 'IMAGE'"
            :src="record.fileUrl"
            class="ds-thumb"
          />
          <div v-else-if="record.content" class="ds-text-preview">{{ shortText(record.content, 28) }}</div>
          <a-icon v-else type="file" class="ds-file-icon" />
        </div>
        <div slot="content" slot-scope="text, record">
          <span v-if="record.content">{{ shortText(record.content, 40) }}</span>
          <span v-else class="an-muted">{{ record.fileName || '-' }}</span>
        </div>
        <div slot="meta" slot-scope="text, record">
          <span class="an-muted">
            {{ record.width ? record.width + '×' + record.height : '' }}
            {{ record.fileSize ? ' · ' + fileSize(record.fileSize) : '' }}
          </span>
        </div>
        <div slot="action" slot-scope="text, record">
          <a-popconfirm title="确认删除该样本？" ok-text="删除" cancel-text="取消" @confirm="removeItem(record)">
            <a class="ds-danger">删除</a>
          </a-popconfirm>
        </div>
      </a-table>
      <div class="ds-pager">
        <a-pagination
          :current="itemPageNum"
          :page-size="itemPageSize"
          :total="itemTotal"
          show-less-items
          size="small"
          @change="onItemPage"
        />
      </div>
    </a-drawer>

    <!-- 批量文本 -->
    <a-modal
      v-model="textModal"
      title="批量录入文本样本"
      :confirm-loading="textSaving"
      ok-text="导入"
      @ok="submitText"
    >
      <p class="ds-modal-tip">每行一条样本，空行会被忽略。当前数据集：{{ currentDataset ? currentDataset.datasetName : '' }}</p>
      <a-textarea v-model="textContent" :rows="10" placeholder="第一行文本&#10;第二行文本&#10;..." />
    </a-modal>

    <!-- 上传文件 -->
    <a-modal
      v-model="uploadModal"
      title="上传样本文件"
      :confirm-loading="uploading"
      ok-text="开始上传"
      @ok="submitUpload"
    >
      <p class="ds-modal-tip">
        支持图片（jpg/png/svg/webp/tif/tiff）、音频（mp3/wav）、视频（mp4/webm）、文档（xlsx/xls/pdf），可多选。
      </p>
      <a-upload
        :file-list="fileList"
        :multiple="true"
        :before-upload="beforeUpload"
        @change="onFileChange"
      >
        <a-button icon="upload">选择文件</a-button>
      </a-upload>
      <p class="ds-modal-tip" style="margin-top: 12px">
        已选 <b>{{ fileList.length }}</b> 个文件，确认后统一上传。
      </p>
    </a-modal>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import annotationService from '../data/annotationService'
import { DATA_TYPES, typeMeta } from '../utils/constants'
import { fmtDate, fileSize, shortText } from '../utils/format'

function blankForm() {
  return {
    id: null,
    datasetCode: '',
    datasetName: '',
    dataType: 'IMAGE',
    status: 'ENABLED',
    description: ''
  }
}

export default {
  name: 'DatasetView',
  components: { PageHead },
  data() {
    return {
      loading: false,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      filters: { keyword: '', dataType: undefined, status: undefined },
      dataTypes: DATA_TYPES,
      modalVisible: false,
      saving: false,
      form: blankForm(),
      columns: [
        { title: '数据集', key: 'name', scopedSlots: { customRender: 'name' }, width: '28%' },
        { title: '类型', key: 'type', scopedSlots: { customRender: 'type' }, width: 180 },
        { title: '样本数', dataIndex: 'itemTotal', scopedSlots: { customRender: 'itemTotal' }, width: 100 },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 90 },
        { title: '创建时间', dataIndex: 'createTime', scopedSlots: { customRender: 'createTime' }, width: 150 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 200 }
      ],

      itemDrawer: false,
      currentDataset: null,
      items: [],
      itemTotal: 0,
      itemPageNum: 1,
      itemPageSize: 10,
      itemKeyword: '',
      itemLoading: false,
      itemColumns: [
        { title: '预览', key: 'preview', scopedSlots: { customRender: 'preview' }, width: 80 },
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '内容 / 文件', key: 'content', scopedSlots: { customRender: 'content' } },
        { title: '规格', key: 'meta', scopedSlots: { customRender: 'meta' }, width: 170 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 80 }
      ],

      textModal: false,
      textContent: '',
      textSaving: false,

      uploadModal: false,
      fileList: [],
      uploading: false
    }
  },
  created() {
    this.load()
  },
  methods: {
    typeOf(code) {
      return typeMeta(code)
    },
    fmtDate,
    fileSize,
    shortText,
    onPageChange(page) {
      this.pageNum = page
      this.load()
    },
    reload() {
      this.pageNum = 1
      this.load()
    },
    load() {
      this.loading = true
      annotationService
        .datasetPage({
          keyword: this.filters.keyword,
          dataType: this.filters.dataType,
          status: this.filters.status,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        .then(res => {
          this.rows = (res.data && res.data.items) || []
          this.total = (res.data && res.data.total) || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    openCreate() {
      this.form = blankForm()
      this.modalVisible = true
    },
    openEdit(record) {
      this.form = {
        id: record.id,
        datasetCode: record.datasetCode,
        datasetName: record.datasetName,
        dataType: record.dataType,
        status: record.status,
        description: record.description
      }
      this.modalVisible = true
    },
    save() {
      if (!this.form.datasetName || !this.form.datasetName.trim()) {
        this.$message.warning('请填写数据集名称')
        return
      }
      this.saving = true
      const payload = {
        datasetCode: this.form.datasetCode,
        datasetName: this.form.datasetName,
        dataType: this.form.dataType,
        status: this.form.status,
        description: this.form.description
      }
      const request = this.form.id
        ? annotationService.datasetUpdate(this.form.id, payload)
        : annotationService.datasetCreate(payload)
      request
        .then(() => {
          this.$message.success('数据集已保存')
          this.modalVisible = false
          this.load()
        })
        .finally(() => {
          this.saving = false
        })
    },
    remove(record) {
      annotationService.datasetRemove(record.id).then(() => {
        this.$message.success('数据集已删除')
        this.load()
      })
    },
    openItems(record) {
      this.currentDataset = record
      this.items = []
      this.itemTotal = 0
      this.itemPageNum = 1
      this.itemKeyword = ''
      this.itemDrawer = true
      this.loadItems()
    },
    loadItems() {
      if (!this.currentDataset) return
      this.itemLoading = true
      annotationService
        .datasetItems(this.currentDataset.id, {
          keyword: this.itemKeyword,
          pageNum: this.itemPageNum,
          pageSize: this.itemPageSize
        })
        .then(res => {
          this.items = ((res.data && res.data.items) || []).map(x => ({
            ...x,
            dataType: this.currentDataset.dataType
          }))
          this.itemTotal = (res.data && res.data.total) || 0
        })
        .finally(() => {
          this.itemLoading = false
        })
    },
    onItemPage(page) {
      this.itemPageNum = page
      this.loadItems()
    },
    removeItem(record) {
      annotationService.datasetItemRemove(record.id).then(() => {
        this.$message.success('样本已删除')
        this.loadItems()
        this.load()
      })
    },
    openTextModal() {
      this.textContent = ''
      this.textModal = true
    },
    submitText() {
      const lines = (this.textContent || '')
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(Boolean)
      if (!lines.length) {
        this.$message.warning('请至少输入一行文本')
        return
      }
      this.textSaving = true
      annotationService
        .datasetItemAddText(this.currentDataset.id, lines)
        .then(res => {
          this.$message.success(`已导入 ${res.data.added} 条文本样本`)
          this.textModal = false
          this.loadItems()
          this.load()
        })
        .finally(() => {
          this.textSaving = false
        })
    },
    openUploadModal() {
      this.fileList = []
      this.uploadModal = true
    },
    beforeUpload() {
      return false
    },
    onFileChange(info) {
      this.fileList = info.fileList
    },
    submitUpload() {
      if (!this.fileList.length) {
        this.$message.warning('请先选择文件')
        return
      }
      this.uploading = true
      const files = this.fileList.map(f => f.originFileObj || f)
      annotationService
        .datasetItemUpload(this.currentDataset.id, files)
        .then(res => {
          this.$message.success(`已上传 ${res.data.added} 个样本`)
          this.uploadModal = false
          this.loadItems()
          this.load()
        })
        .finally(() => {
          this.uploading = false
        })
    }
  }
}
</script>

<style scoped>
.ds-table {
  padding: 4px 4px 0;
}
.ds-name {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--an-ink);
}
.ds-code {
  margin-top: 2px;
  font-size: 11.5px;
  color: #94a3b8;
}
.ds-tag {
  border: none;
  font-size: 11px;
  padding: 0 6px;
  margin: 0;
}
.ds-storage {
  margin-left: 4px;
  font-size: 12px;
  color: var(--an-muted);
}
.ds-danger {
  color: #dc2626;
}
.ds-pager {
  display: flex;
  justify-content: flex-end;
  padding: 14px 8px;
}
.ds-form {
  margin-top: 8px;
}
.ds-item-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.ds-item-toolbar-left,
.ds-item-toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ds-thumb {
  width: 54px;
  height: 36px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid var(--an-line-soft);
}
.ds-text-preview {
  font-size: 11px;
  color: var(--an-muted);
  line-height: 1.4;
}
.ds-file-icon {
  font-size: 18px;
  color: #94a3b8;
}
.ds-modal-tip {
  font-size: 12px;
  color: var(--an-muted);
  line-height: 1.7;
}
</style>
