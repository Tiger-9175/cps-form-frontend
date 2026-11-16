<!--
  资产分类目录管理视图（GB/T 47949）
  功能：三级分类目录树管理（结构化/半结构化/非结构化 → 类 → 子类）
  支持：树形展示、新增根/子节点、编辑、删除、启用/禁用
-->
<template>
  <div class="asset-category-view"><div class="content-body">
      <a-row :gutter="16">
        <!-- 左侧：分类树 -->
        <a-col :span="14">
          <div class="tree-panel">
            <div class="panel-header">
              <span class="panel-title">分类目录树</span>
              <a-button type="primary" size="small" @click="showModal(null)">
                <a-icon type="plus" /> 新增根分类
              </a-button>
            </div>
            <a-spin :spinning="loading">
              <a-tree
                :tree-data="treeData"
                :expanded-keys="expandedKeys"
                @expand="onExpand"
                class="category-tree"
              >
                <template slot="title" slot-scope="node">
                  <div class="tree-node">
                    <span class="node-name">{{ node.title }}</span>
                    <a-tag :color="getLevelColor(node.levelNum)" size="small" class="node-tag">
                      L{{ node.levelNum }}
                    </a-tag>
                    <a-tag v-if="node.categoryType" size="small" class="node-tag">
                      {{ node.categoryType }}
                    </a-tag>
                    <a-tag v-if="node.enabled === 0" color="default" size="small">禁用</a-tag>
                    <span class="node-actions">
                      <a-button type="link" size="small" @click.stop="showModal(node)">编辑</a-button>
                      <a-button type="link" size="small" @click.stop="showAddChildModal(node)">
                        <a-icon type="plus" />子分类
                      </a-button>
                      <a-popconfirm title="确定删除？子节点需先删除" @confirm="removeNode(node)">
                        <a-button type="link" size="small" style="color: #ff4d4f" @click.stop>删除</a-button>
                      </a-popconfirm>
                    </span>
                  </div>
                </template>
              </a-tree>
            </a-spin>
          </div>
        </a-col>

        <!-- 右侧：说明信息 -->
        <a-col :span="10">
          <div class="info-panel">
            <div class="panel-header">
              <span class="panel-title">分类体系说明</span>
            </div>
            <a-alert
              type="info"
              show-icon
              message="GB/T 47949 资产分类体系"
              description="本目录树供资产目录模块打标使用。打标后通过标签回写通道写入 TABLE_BUSINESS_META 的 assetCategoryCode/assetCategoryName 字段。"
              style="margin-bottom: 16px"
            />
            <a-descriptions title="三级结构" :column="1" bordered size="small">
              <a-descriptions-item label="一级 - 数据形态">
                <template v-if="level1List.length">
                  <a-tag v-for="(n, i) in level1List" :key="n.id" :color="level1Color(i)" style="margin-bottom: 4px">
                    {{ n.name }}
                  </a-tag>
                </template>
                <span v-else class="empty-hint">暂无</span>
              </a-descriptions-item>
              <a-descriptions-item label="二级 - 业务类别">
                <span v-if="level2List.length">{{ level2List.map(n => n.name).join(' / ') }}</span>
                <span v-else class="empty-hint">暂无</span>
              </a-descriptions-item>
              <a-descriptions-item label="三级 - 细分子类">
                <span v-if="level3List.length">{{ level3List.map(n => n.name).join(' / ') }}</span>
                <span v-else class="empty-hint">暂无</span>
              </a-descriptions-item>
            </a-descriptions>
            <a-divider />
            <a-statistic title="分类总数" :value="stats.total" />
            <a-row :gutter="16" style="margin-top: 12px">
              <a-col :span="8">
                <a-statistic title="一级" :value="stats.level1" />
              </a-col>
              <a-col :span="8">
                <a-statistic title="二级" :value="stats.level2" />
              </a-col>
              <a-col :span="8">
                <a-statistic title="三级" :value="stats.level3" />
              </a-col>
            </a-row>
          </div>
        </a-col>
      </a-row>
    </div>

    <!-- 新增/编辑弹窗 -->
    <a-modal
      :title="modal.title"
      :visible="modal.visible"
      @ok="handleSave"
      @cancel="modal.visible = false"
      :confirm-loading="saving"
      width="600px"
    >
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="分类编码" required>
              <a-input v-model="modalForm.code" :disabled="!!modalForm.id" placeholder="如 STRUCT_CUSTOMER_BASIC" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="分类名称" required>
              <a-input v-model="modalForm.name" placeholder="如 客户基础信息" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="父分类">
              <a-tree-select
                v-model="modalForm.parentId"
                :tree-data="parentTreeData"
                :dropdown-style="{ maxHeight: '300px', overflow: 'auto' }"
                placeholder="不选则为根分类"
                allow-clear
                tree-default-expand-all
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="适用类型">
              <a-select v-model="modalForm.categoryType">
                <a-select-option value="TABLE">表（TABLE）</a-select-option>
                <a-select-option value="COLUMN">字段（COLUMN）</a-select-option>
                <a-select-option value="BOTH">两者（BOTH）</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="描述">
          <a-textarea v-model="modalForm.description" :rows="3" placeholder="分类描述" />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="排序号">
              <a-input-number v-model="modalForm.sortOrder" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="是否启用">
              <a-switch v-model="modalForm.enabled" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import assetCategoryService from '../data/assetCategoryService'

export default {
  name: 'AssetCategoryView',
  components: {},
  data() {
    return {
      rawList: [],
      treeData: [],
      expandedKeys: [],
      loading: false,
      saving: false,
      modal: {
        visible: false,
        title: ''
      },
      modalForm: {
        id: null,
        code: '',
        name: '',
        parentId: null,
        levelNum: 1,
        categoryType: 'TABLE',
        description: '',
        sortOrder: 0,
        enabled: 1
      }
    }
  },
  computed: {
    parentTreeData() {
      // 构建父分类选择树（仅一级和二级可选为父，三级不能再有子）
      return this.buildTreeSelect(this.rawList.filter(n => n.levelNum < 3))
    },
    stats() {
      return {
        total: this.rawList.length,
        level1: this.rawList.filter(n => n.levelNum === 1).length,
        level2: this.rawList.filter(n => n.levelNum === 2).length,
        level3: this.rawList.filter(n => n.levelNum === 3).length
      }
    },
    level1List() {
      return this.rawList.filter(n => n.levelNum === 1).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    },
    level2List() {
      return this.rawList.filter(n => n.levelNum === 2).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    },
    level3List() {
      return this.rawList.filter(n => n.levelNum === 3).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    }
  },
  created() {
    this.loadData()
  },
  activated() {
    this.loadData()
  },
  methods: {
    async loadData() {
      this.loading = true
      try {
        const tree = await assetCategoryService.getTree(false)
        this.rawList = this.flattenTree(tree)
        this.treeData = this.buildTree(tree)
        // 默认展开一级节点
        this.expandedKeys = this.rawList.filter(n => n.levelNum === 1).map(n => n.id)
      } catch (e) {
      } finally {
        this.loading = false
      }
    },
    /**
     * 将树扁平化为列表
     */
    flattenTree(tree) {
      const result = []
      const walk = (nodes) => {
        if (!nodes) return
        nodes.forEach(n => {
          result.push({
            id: n.id, code: n.code, name: n.name,
            parentId: n.parentId, levelNum: n.levelNum,
            categoryType: n.categoryType, description: n.description,
            sortOrder: n.sortOrder, enabled: n.enabled
          })
          if (n.children) walk(n.children)
        })
      }
      walk(tree)
      return result
    },
    /**
     * 将扁平列表构建为 a-tree 需要的树形结构
     */
    buildTree(tree) {
      // 后端已返回树结构，转为 a-tree 格式
      return tree.map(n => this.toTreeNode(n))
    },
    toTreeNode(node) {
      return {
        key: node.id,
        title: node.name,
        code: node.code,
        levelNum: node.levelNum,
        categoryType: node.categoryType,
        enabled: node.enabled,
        description: node.description,
        sortOrder: node.sortOrder,
        parentId: node.parentId,
        scopedSlots: { title: 'title' },
        children: node.children ? node.children.map(c => this.toTreeNode(c)) : []
      }
    },
    /**
     * 构建树选择器数据
     */
    buildTreeSelect(list) {
      const map = {}
      const roots = []
      list.forEach(n => {
        map[n.id] = {
          key: n.id,
          value: n.id,
          title: n.name,
          children: []
        }
      })
      list.forEach(n => {
        if (n.parentId && map[n.parentId]) {
          map[n.parentId].children.push(map[n.id])
        } else {
          roots.push(map[n.id])
        }
      })
      return roots
    },
    onExpand(keys) {
      this.expandedKeys = keys
    },
    getLevelColor(levelNum) {
      const colors = { 1: 'purple', 2: 'blue', 3: 'green' }
      return colors[levelNum] || 'default'
    },
    level1Color(index) {
      const palette = ['purple', 'cyan', 'orange', 'geekblue', 'magenta', 'green']
      return palette[index % palette.length]
    },
    showModal(node) {
      if (node) {
        this.modal.title = '编辑分类'
        Object.assign(this.modalForm, {
          id: node.key || node.id,
          code: node.code,
          name: node.title || node.name,
          parentId: node.parentId,
          levelNum: node.levelNum,
          categoryType: node.categoryType || 'TABLE',
          description: node.description || '',
          sortOrder: node.sortOrder || 0,
          enabled: node.enabled !== undefined ? node.enabled : 1
        })
      } else {
        this.modal.title = '新增根分类'
        Object.assign(this.modalForm, {
          id: null, code: '', name: '', parentId: null,
          levelNum: 1, categoryType: 'TABLE', description: '',
          sortOrder: 0, enabled: 1
        })
      }
      this.modal.visible = true
    },
    showAddChildModal(node) {
      this.modal.title = '新增子分类'
      Object.assign(this.modalForm, {
        id: null, code: '', name: '',
        parentId: node.key || node.id,
        levelNum: (node.levelNum || 1) + 1,
        categoryType: node.categoryType || 'TABLE',
        description: '', sortOrder: 0, enabled: 1
      })
      this.modal.visible = true
    },
    async handleSave() {
      if (!this.modalForm.code || !this.modalForm.name) {
        this.$message.warning('编码和名称不能为空')
        return
      }
      this.saving = true
      try {
        if (this.modalForm.id) {
          await assetCategoryService.update(this.modalForm.id, this.modalForm)
          this.$message.success('更新成功')
        } else {
          await assetCategoryService.create(this.modalForm)
          this.$message.success('新增成功')
        }
        this.modal.visible = false
        this.loadData()
      } catch (e) {
        this.$message.error('保存失败：' + (e.message || e))
      } finally {
        this.saving = false
      }
    },
    async removeNode(node) {
      try {
        await assetCategoryService.remove(node.key || node.id)
        this.$message.success('删除成功')
        this.loadData()
      } catch (e) {
        this.$message.error('删除失败：' + (e.message || e))
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.asset-category-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px;
}

.content-body {
  flex: 1;
  overflow: auto;
}
.tree-panel, .info-panel {
  background: #fff;
  border-radius: 6px;
  padding: 16px;
  height: calc(100vh - 180px);
  overflow: auto;
  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid #f0f0f0;
    .panel-title {
      font-weight: 600;
      font-size: 14px;
    }
  }
}
.category-tree {
  .tree-node {
    display: flex;
    align-items: center;
    .node-name {
      margin-right: 8px;
    }
    .node-tag {
      margin-left: 4px;
      font-size: 11px;
    }
    .node-actions {
      margin-left: auto;
      display: none;
    }
  }
}
.empty-hint {
  color: #999;
  font-size: 12px;
}
/deep/ .ant-tree li:hover .node-actions {
  display: inline;
}
</style>
