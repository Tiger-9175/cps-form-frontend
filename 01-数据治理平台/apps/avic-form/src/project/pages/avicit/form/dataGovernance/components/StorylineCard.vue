<!--
  数据故事线组件
  功能：可视化展示数据表的上下游血缘关系节点链
-->
<template>
  <div class="storyline-card" v-if="nodes.length">
    <div class="story-item" v-for="(node, idx) in nodes" :key="idx">
      <div class="story-arrow" v-if="idx > 0">↓</div>
      <div class="story-node" :style="{ borderLeftColor: nodeColor(idx) }">
        <div class="node-name">{{ node.tableName }}</div>
        <div class="node-col" v-if="node.columnName">{{ node.columnName }}</div>
        <div class="node-depth">深度 {{ node.depth }}</div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'StorylineCard',
  props: { nodes: { type: Array, default: function() { return []; } } },
  methods: {
    nodeColor: function(idx) { return idx === 0 ? '#52c41a' : idx < 3 ? '#1890ff' : '#faad14'; }
  }
}
</script>

<style scoped>
.storyline-card { padding: 8px 0; }
.story-item { display: flex; flex-direction: column; align-items: center; }
.story-arrow { font-size: 16px; color: #999; padding: 2px 0; }
.story-node { border-left: 4px solid; padding: 4px 12px; margin: 2px 0; background: rgba(0,0,0,0.02); border-radius: 0 4px 4px 0; min-width: 200px; }
.node-name { font-weight: 600; }
.node-col { font-size: 12px; color: #666; }
.node-depth { font-size: 11px; color: #999; }
</style>
