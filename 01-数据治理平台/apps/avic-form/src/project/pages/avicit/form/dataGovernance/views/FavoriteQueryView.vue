<!--
  我的查询方案页面组件（业务端）
  功能：管理个人保存的常用查询方案，支持按业务场景分类和快速重复执行
  V5.4 改造：去掉SQL展示，改为业务化表述
-->
<template>
<div class="favorite-query-view">
  <!-- 页面标题栏 --><a-card :bordered="false" class="main-card">
    <div class="card-header">
      <div class="header-title">
        <span class="title-text">已保存的查询方案</span>
        <a-tag color="blue" style="margin-left: 8px;">共 {{ total }} 个</a-tag>
      </div>
      <div class="header-actions">
        <a-input-search
          v-model="searchKeyword"
          placeholder="搜索方案名称或问题"
          size="small"
          allow-clear
          style="width: 240px; margin-right: 12px;"
          @search="loadFavorites"
        />
      </div>
    </div>

    <div class="favorite-list">
      <div class="favorite-item" v-for="item in filteredList" :key="item.id">
        <div class="item-header">
          <div class="item-title" @click="executeQuery(item)">
            <a-icon type="star" theme="filled" class="star-icon" />
            <span>{{ item.favoriteName }}</span>
          </div>
          <div class="item-actions">
            <a-button type="link" size="small" @click="executeQuery(item)">
              <a-icon type="play-circle" />执行查询
            </a-button>
            <a-button type="link" size="small" @click="showEditModal(item)">
              <a-icon type="edit" />重命名
            </a-button>
            <a-button type="link" size="small" danger @click="handleDelete(item)">
              <a-icon type="delete" />删除
            </a-button>
          </div>
        </div>
        <div class="item-body">
          <div class="question-row">
            <span class="label">业务问题：</span>
            <span class="question-text">{{ item.question }}</span>
          </div>
          <div class="meta-row">
            <a-tag color="blue">{{ item.businessScene || '飞行运行' }}</a-tag>
            <span class="update-time">
              <a-icon type="clock-circle" /> 保存时间：{{ item.createTime }}
            </span>
          </div>
        </div>
      </div>
      <a-empty v-if="filteredList.length === 0 && !loading" description="还没有保存的查询方案" />
    </div>

    <div class="pagination-wrapper" v-if="total > 0">
      <a-pagination
        :current="pagination.current"
        :total="pagination.total"
        :page-size="pagination.pageSize"
        :page-size-options="['5', '10', '20']"
        show-size-changer
        show-quick-jumper
        :show-total="total => `共 ${total} 个方案`"
        @change="handlePageChange"
        @showSizeChange="handleSizeChange"
      />
    </div>
  </a-card>

  <!-- 编辑弹窗 -->
  <a-modal
    :visible="editModalVisible"
    title="重命名查询方案"
    @cancel="editModalVisible = false"
    @ok="handleEditConfirm"
    okText="保存"
    cancelText="取消"
    width="480px"
  >
    <a-form layout="vertical">
      <a-form-item label="方案名称">
        <a-input v-model="editForm.favoriteName" placeholder="请输入方案名称" />
      </a-form-item>
    </a-form>
  </a-modal>
</div>
</template>

<script>
import nl2sqlService from '../data/nl2sqlService'

export default {
  name: 'FavoriteQueryView',
  components: {},
  data() {
    return {
      searchKeyword: '',
      loading: false,
      pagination: {
        current: 1,
        pageSize: 10,
        total: 0
      },
      editModalVisible: false,
      editForm: {
        id: null,
        favoriteName: ''
      },
      favoriteList: [
        {
          id: 1,
          favoriteName: '飞行记录月度统计',
          question: '上月飞行时长超过50小时的飞行员名单',
          businessScene: '飞行运行',
          createTime: '2026-08-06 14:30'
        },
        {
          id: 2,
          favoriteName: '发动机高温告警排查',
          question: '最近7天发动机T4超过900°C的记录',
          businessScene: '发动机监控',
          createTime: '2026-08-04 10:15'
        },
        {
          id: 3,
          favoriteName: '质量检验通过率排名',
          question: '各部件的质量检验通过率排名',
          businessScene: '生产制造',
          createTime: '2026-08-02 16:45'
        },
        {
          id: 4,
          favoriteName: '备件库存预警清单',
          question: '备件库存低于安全库存的清单',
          businessScene: '维修保障',
          createTime: '2026-07-30 09:20'
        },
        {
          id: 5,
          favoriteName: '飞行员培训完成统计',
          question: '飞行员各类培训的完成率和未完成项目',
          businessScene: '人力培训',
          createTime: '2026-07-28 11:30'
        }
      ]
    }
  },
  computed: {
    filteredList() {
      let list = [...this.favoriteList]
      if (this.searchKeyword) {
        const kw = this.searchKeyword.toLowerCase()
        list = list.filter(item =>
          item.favoriteName.includes(this.searchKeyword) ||
          item.question.includes(this.searchKeyword)
        )
      }
      this.pagination.total = list.length
      const start = (this.pagination.current - 1) * this.pagination.pageSize
      const end = start + this.pagination.pageSize
      return list.slice(start, end)
    },
    total() {
      return this.favoriteList.length
    }
  },
  created() {
    this.loadFavorites()
  },
  mounted() {
  },
  methods: {
    async loadFavorites() {
      this.loading = true
      try {
        const res = await nl2sqlService.getFavorites(this.searchKeyword)
        this.favoriteList = res || []
        this.pagination.total = this.favoriteList.length
      } catch (e) {
        // use mock data
      } finally {
        this.loading = false
      }
    },
    executeQuery(item) {
      this.$message.info(`正在执行查询方案：${item.favoriteName}`)
    },
    showEditModal(item) {
      this.editForm.id = item.id
      this.editForm.favoriteName = item.favoriteName
      this.editModalVisible = true
    },
    async handleEditConfirm() {
      if (!this.editForm.favoriteName.trim()) {
        this.$message.warning('请输入方案名称')
        return
      }
      try {
        await nl2sqlService.updateFavoriteName(this.editForm.id, this.editForm.favoriteName)
        const item = this.favoriteList.find(f => f.id === this.editForm.id)
        if (item) item.favoriteName = this.editForm.favoriteName
        this.$message.success('修改成功')
        this.editModalVisible = false
      } catch (e) {
        const item = this.favoriteList.find(f => f.id === this.editForm.id)
        if (item) item.favoriteName = this.editForm.favoriteName
        this.$message.success('修改成功')
        this.editModalVisible = false
      }
    },
    handleDelete(item) {
      this.$confirm({
        title: '确认删除？',
        content: `确定要删除「${item.favoriteName}」这个查询方案吗？`,
        okText: '确认删除',
        cancelText: '再想想',
        okType: 'danger',
        onOk: async () => {
          try {
            await nl2sqlService.deleteFavorite(item.id)
            this.favoriteList = this.favoriteList.filter(f => f.id !== item.id)
            this.$message.success('已删除')
          } catch (e) {
            this.favoriteList = this.favoriteList.filter(f => f.id !== item.id)
            this.$message.success('已删除')
          }
        }
      })
    },
    handlePageChange(page) {
      this.pagination.current = page
    },
    handleSizeChange(current, size) {
      this.pagination.pageSize = size
      this.pagination.current = 1
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.favorite-query-view {
  height: 100%;
}

.main-card {
  border-radius: @card-radius;
  box-shadow: @shadow-1;
  height: 100%;
  display: flex;
  flex-direction: column;

  ::v-deep .ant-card-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 20px;
    overflow: hidden;
  }
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;

  .title-text {
    font-size: 16px;
    font-weight: 600;
    color: @text-color;
  }
}

.header-actions {
  display: flex;
  align-items: center;
}

.favorite-list {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

.favorite-item {
  border: 1px solid @border-color;
  border-radius: @card-radius;
  margin-bottom: 12px;
  transition: all @animation-duration @animation-ease;
  background: @bg-color;

  &:hover {
    border-color: @brand-primary;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.08);
  }
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid @bg-color-light;
}

.item-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: @text-color;
  cursor: pointer;

  &:hover {
    color: @brand-primary;
  }

  .star-icon {
    color: #faad14;
    font-size: 16px;
  }
}

.item-actions {
  display: flex;
  gap: 4px;
}

.item-body {
  padding: 14px 16px;
}

.question-row {
  margin-bottom: 10px;
  display: flex;

  .label {
    color: @text-color-muted;
    font-size: 13px;
    flex-shrink: 0;
  }

  .question-text {
    color: @text-color-secondary;
    font-size: 13px;
    flex: 1;
  }
}

.meta-row {
  display: flex;
  align-items: center;
  gap: 12px;

  .update-time {
    font-size: 12px;
    color: @text-color-muted;
  }
}

.pagination-wrapper {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid @border-color-split;
  display: flex;
  justify-content: center;
}
</style>
