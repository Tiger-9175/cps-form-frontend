<!--
  CategoryTree —— 成果种类树（a-tree，antdv 1.7.8 写法）
  ★ 1.7.8 自定义字段用 :replaceFields（不是 2.x 的 :fieldNames）
-->
<template>
  <div class="category-tree">
    <div class="tree-header">
      <span class="tree-title">
        <a-icon type="apartment" /> 成果种类
      </span>
      <a-button type="link" size="small" :loading="loading" @click="$emit('refresh')">
        <a-icon type="reload" />
      </a-button>
    </div>

    <a-spin :spinning="loading">
      <a-empty v-if="!loading && !treeData.length" description="尚未初始化成果种类" />

      <a-tree
        v-else
        :tree-data="treeData"
        :replace-fields="replaceFields"
        :selected-keys="computedSelectedKeys"
        :default-expand-all="true"
        show-line
        block-node
        @select="onSelect"
      >
        <template slot="title" slot-scope="node">
          <span class="tree-node-title">
            {{ node.title }}
            <a-tag v-if="node.status === 'DISABLED'" class="tree-node-tag">停用</a-tag>
          </span>
        </template>
      </a-tree>
    </a-spin>
  </div>
</template>

<script>
export default {
  name: 'CategoryTree',
  props: {
    treeData: { type: Array, default: () => [] },
    selectedKey: { type: [String, Number], default: null },
    loading: { type: Boolean, default: false }
  },
  data() {
    return {
      // 1.7.8：a-tree 默认字段是 title/key/children，这里显式声明便于日后调整
      replaceFields: { title: 'title', key: 'key', children: 'children' }
    }
  },
  computed: {
    computedSelectedKeys() {
      return this.selectedKey == null ? [] : [String(this.selectedKey)]
    }
  },
  methods: {
    onSelect(selectedKeys, e) {
      // 再次点击同一节点会取消选中 —— 保持选中态，直接忽略
      if (!selectedKeys || !selectedKeys.length) return
      const node = e && e.node && e.node.dataRef ? e.node.dataRef : null
      const key = selectedKeys[0]
      this.$emit('select', key, node)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.category-tree {
  .tree-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 8px;
    margin-bottom: 8px;
    border-bottom: 1px solid @border-color-split;

    .tree-title {
      font-weight: @font-weight-medium;
      color: @text-color;
    }
  }

  .tree-node-tag {
    margin-left: 6px;
    transform: scale(0.85);
  }
}
</style>
