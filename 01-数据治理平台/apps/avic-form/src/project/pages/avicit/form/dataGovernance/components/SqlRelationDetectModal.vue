<!--
  SQL 关系识别弹窗组件（SqlRelationDetectModal）

  功能说明：
    通过粘贴建表 DDL 或查询 SQL，自动识别表间的外键/JOIN 关联关系，
    预览识别结果后由用户勾选确认，将确认的关系作为"待审查"状态导入到关系配置表。

  支持两种输入模式：
    1. 建表 DDL 模式：解析 CREATE TABLE 语句中的 FOREIGN KEY ... REFERENCES ...
    2. 查询 SQL 模式：解析 SELECT 语句中的 JOIN ... ON a.col = b.col

  交互流程：
    输入 SQL → 点击"解析" → 展示识别到的关系候选列表 → 勾选 → 确认导入

  使用方式：
    <SqlRelationDetectModal :visible.sync="showSqlDetect" @detect-success="onDetectSuccess" />
-->
<template>
  <a-modal
    :visible="visible"
    title="SQL 识别关联关系"
    width="720px"
    :footer="null"
    @cancel="handleCancel"
  >
    <!-- Tab 切换：DDL / 查询 SQL -->
    <a-radio-group v-model="detectMode" style="margin-bottom: 12px;">
      <a-radio-button value="ddl">建表 DDL</a-radio-button>
      <a-radio-button value="query">查询 SQL</a-radio-button>
    </a-radio-group>

    <!-- SQL 输入区 -->
    <div class="sql-input-section">
      <div class="input-hint">
        <a-icon type="info-circle" />
        <span v-if="detectMode === 'ddl'">粘贴 CREATE TABLE 语句，系统将自动解析 FOREIGN KEY ... REFERENCES 约束识别关联关系</span>
        <span v-else>粘贴 SELECT 查询语句，系统将自动解析 JOIN ... ON 条件识别关联关系</span>
      </div>
      <a-textarea
        v-model="sqlText"
        :rows="8"
        :placeholder="placeholderText"
        class="sql-textarea"
      />
      <div class="input-actions">
        <a-button size="small" @click="loadExample">载入示例</a-button>
        <a-button size="small" @click="sqlText = ''">清空</a-button>
        <a-button type="primary" :loading="parsing" :disabled="!sqlText.trim()" @click="parseSql">
          <a-icon type="search" />解析 SQL
        </a-button>
      </div>
    </div>

    <!-- 预览结果 -->
    <div v-if="preview" class="preview-section">
      <a-alert type="info" style="margin-bottom: 8px;">
        <template #message>
          识别到 {{ preview.total }} 条关系 | 有效 {{ preview.valid }} | 无效 {{ preview.failed }}
          <span v-if="preview.valid > 0" class="select-actions">
            <a-button type="link" size="small" @click="selectAllValid">全选有效</a-button>
            <a-button type="link" size="small" @click="clearSelection">取消全选</a-button>
          </span>
        </template>
      </a-alert>

      <vxe-table
        ref="previewTable"
        :data="preview.details"
        size="small"
        max-height="280"
        border
        stripe
        :row-config="{ isHover: true }"
        @checkbox-all="handleCheckboxChange"
        @checkbox-change="handleCheckboxChange"
      >
        <vxe-column type="checkbox" width="50" />
        <vxe-column field="row" title="#" width="50" />
        <vxe-column field="childTable" title="子表" min-width="120" show-overflow="title" />
        <vxe-column field="childColumn" title="子表字段" min-width="100" show-overflow="title" />
        <vxe-column field="parentTable" title="主表" min-width="120" show-overflow="title" />
        <vxe-column field="parentColumn" title="主表字段" min-width="100" show-overflow="title" />
        <vxe-column field="status" title="状态" width="80">
          <template #default="{ row }">
            <a-tag :color="row.status === 'VALID' ? 'green' : 'red'">
              {{ row.status === 'VALID' ? '有效' : '无效' }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="message" title="说明" min-width="140" show-overflow="title" />
      </vxe-table>

      <div class="confirm-actions">
        <span class="selected-info" v-if="selectedCount > 0">已选 {{ selectedCount }} 条</span>
        <a-button @click="handleCancel">取消</a-button>
        <a-button
          type="primary"
          :loading="importing"
          :disabled="selectedCount === 0"
          @click="confirmImport"
        >
          确认导入 {{ selectedCount }} 条
        </a-button>
      </div>
    </div>
  </a-modal>
</template>

<script>
/**
 * SQL 关系识别弹窗
 * 通过正则解析 DDL 的 FOREIGN KEY 或查询 SQL 的 JOIN ON 条件，识别表间关联关系
 */
import relationService from '../data/relationService'
import schemaService from '../data/schemaService'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'

export default {
  name: 'SqlRelationDetectModal',
  props: {
    visible: { type: Boolean, default: false }
  },
  data() {
    return {
      // 识别模式：ddl=建表DDL，query=查询SQL
      detectMode: 'ddl',
      // SQL 输入文本
      sqlText: '',
      // 解析中状态
      parsing: false,
      // 导入中状态
      importing: false,
      // 预览结果对象 { total, valid, failed, details: [] }
      preview: null,
      // 已选中的关系行
      selectedRows: []
    }
  },
  computed: {
    /**
     * SQL 输入框占位提示文本，根据模式切换
     */
    placeholderText() {
      if (this.detectMode === 'ddl') {
        return '在此粘贴 CREATE TABLE 语句，例如：\nCREATE TABLE flight_record (\n  id NUMBER PRIMARY KEY,\n  route_id NUMBER,\n  CONSTRAINT fk_route FOREIGN KEY (route_id) REFERENCES flight_route(id)\n);'
      }
      return '在此粘贴 SELECT 查询语句，例如：\nSELECT * FROM flight_record fr\nJOIN flight_route r ON fr.route_id = r.id\nJOIN aircraft a ON fr.aircraft_id = a.id'
    },
    /**
     * 已选中的有效关系数量
     */
    selectedCount() {
      return this.selectedRows.length
    }
  },
  watch: {
    /**
     * 切换模式时清空输入和预览
     */
    detectMode() {
      this.preview = null
      this.selectedRows = []
    }
  },
  methods: {
    /**
     * 载入示例 SQL，方便用户参考输入格式
     */
    loadExample() {
      if (this.detectMode === 'ddl') {
        this.sqlText = `-- 示例：包含外键约束的建表语句
CREATE TABLE flight_record (
  id NUMBER PRIMARY KEY,
  flight_no VARCHAR2(50),
  route_id NUMBER,
  aircraft_id NUMBER,
  CONSTRAINT fk_route FOREIGN KEY (route_id) REFERENCES flight_route(id)
);

CREATE TABLE flight_leg (
  id NUMBER PRIMARY KEY,
  record_id NUMBER,
  airport_code VARCHAR2(10),
  CONSTRAINT fk_record FOREIGN KEY (record_id) REFERENCES flight_record(id)
);`
      } else {
        this.sqlText = `-- 示例：包含 JOIN 条件的查询语句
SELECT fr.flight_no, r.route_name, a.aircraft_model
FROM flight_record fr
JOIN flight_route r ON fr.route_id = r.id
JOIN aircraft a ON fr.aircraft_id = a.id
LEFT JOIN flight_leg fl ON fl.record_id = fr.id`
      }
    },

    /**
     * 解析 SQL，识别关联关系
     * 根据 detectMode 调用不同的解析逻辑
     */
    parseSql() {
      this.parsing = true
      // 使用 setTimeout 模拟异步解析，避免长时间阻塞 UI
      setTimeout(() => {
        try {
          let details = []
          if (this.detectMode === 'ddl') {
            details = this.parseDdlRelations(this.sqlText)
          } else {
            details = this.parseQueryRelations(this.sqlText)
          }
          // 统计有效/无效数量
          const valid = details.filter(d => d.status === 'VALID').length
          this.preview = {
            total: details.length,
            valid,
            failed: details.length - valid,
            details
          }
          this.selectedRows = []
          if (details.length === 0) {
            this.$message.info('未识别到关联关系，请检查 SQL 语句格式')
          } else {
            this.$message.success(`识别到 ${details.length} 条关系，其中有效 ${valid} 条`)
          }
        } catch (e) {
          this.$message.error('SQL 解析失败：' + (e.message || '未知错误'))
        } finally {
          this.parsing = false
        }
      }, 300)
    },

    /**
     * 解析建表 DDL 中的 FOREIGN KEY 约束
     * 支持 Oracle / MySQL / PostgreSQL 语法：
     *   CONSTRAINT name FOREIGN KEY (col) REFERENCES table(col)
     *   FOREIGN KEY (col) REFERENCES table(col)
     *   FOREIGN KEY (col1, col2) REFERENCES table(col1, col2)
     * 同时也会解析表名（CREATE TABLE xxx）
     * @param {string} sql - 建表 DDL 文本
     * @returns {Array} 关系详情列表
     */
    parseDdlRelations(sql) {
      const results = []
      let rowNum = 1

      // 1. 先按 CREATE TABLE 语句拆分，提取每段 DDL 的表名
      // 匹配 CREATE TABLE [schema.]table_name ( ... );
      const createRegex = /CREATE\s+TABLE\s+(?:[\w]+\.)?["`]?(\w+)["`]?\s*\(([\s\S]*?)\)\s*;/gi
      let createMatch
      while ((createMatch = createRegex.exec(sql)) !== null) {
        const tableName = createMatch[1]
        const tableBody = createMatch[2]

        // 2. 在表定义体中查找 FOREIGN KEY 约束
        // 匹配 FOREIGN KEY (col) REFERENCES table(col)
        const fkRegex = /FOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+(?:[\w]+\.)?["`]?(\w+)["`]?\s*\(([^)]+)\)/gi
        let fkMatch
        while ((fkMatch = fkRegex.exec(tableBody)) !== null) {
          const childCols = fkMatch[1].split(',').map(c => c.trim().replace(/[`"]/g, ''))
          const parentTable = fkMatch[2]
          const parentCols = fkMatch[3].split(',').map(c => c.trim().replace(/[`"]/g, ''))

          // 多列外键按位置配对生成多条关系
          for (let i = 0; i < childCols.length; i++) {
            const childCol = childCols[i] || ''
            const parentCol = parentCols[i] || ''
            const isValid = childCol && parentTable && parentCol

            results.push({
              row: rowNum++,
              childTable: tableName,
              childColumn: childCol,
              parentTable: parentTable,
              parentColumn: parentCol,
              relationType: '一对多',
              status: isValid ? 'VALID' : 'INVALID',
              message: isValid ? 'DDL 外键约束识别' : '字段解析不完整'
            })
          }
        }
      }

      // 3. 兜底：如果按 CREATE TABLE 拆分没识别到，尝试整体匹配 FOREIGN KEY
      if (results.length === 0) {
        const standaloneFkRegex = /FOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+(?:[\w]+\.)?["`]?(\w+)["`]?\s*\(([^)]+)\)/gi
        let standaloneMatch
        while ((standaloneMatch = standaloneFkRegex.exec(sql)) !== null) {
          const childCols = standaloneMatch[1].split(',').map(c => c.trim().replace(/[`"]/g, ''))
          const parentTable = standaloneMatch[2]
          const parentCols = standaloneMatch[3].split(',').map(c => c.trim().replace(/[`"]/g, ''))

          for (let i = 0; i < childCols.length; i++) {
            const childCol = childCols[i] || ''
            const parentCol = parentCols[i] || ''
            results.push({
              row: rowNum++,
              childTable: '(未识别表名)',
              childColumn: childCol,
              parentTable: parentTable,
              parentColumn: parentCol,
              relationType: '一对多',
              status: childCol && parentCol ? 'VALID' : 'INVALID',
              message: '外键约束识别（表名未识别，请手动补充）'
            })
          }
        }
      }

      return results
    },

    /**
     * 解析查询 SQL 中的 JOIN 条件
     * 支持：
     *   JOIN table ON a.col = b.col
     *   INNER JOIN / LEFT JOIN / RIGHT JOIN / FULL JOIN
     *   表别名 ON alias.col = alias.col
     * @param {string} sql - 查询 SQL 文本
     * @returns {Array} 关系详情列表
     */
    parseQueryRelations(sql) {
      const results = []
      let rowNum = 1

      // 1. 提取主表（FROM 后第一个表）
      const fromRegex = /FROM\s+(?:[\w]+\.)?["`]?(\w+)["`]?(?:\s+(?:AS\s+)?(\w+))?/i
      const fromMatch = sql.match(fromRegex)
      const mainTable = fromMatch ? fromMatch[1] : ''
      const mainAlias = fromMatch && fromMatch[2] ? fromMatch[2] : mainTable

      // 2. 构建别名→表名 映射表
      const aliasMap = {}
      if (mainTable) {
        aliasMap[mainAlias.toLowerCase()] = mainTable
        aliasMap[mainTable.toLowerCase()] = mainTable
      }

      // 3. 匹配所有 JOIN 子句，提取被 JOIN 的表和别名
      const joinTableRegex = /(?:INNER|LEFT|RIGHT|FULL|CROSS)?\s*JOIN\s+(?:[\w]+\.)?["`]?(\w+)["`]?(?:\s+(?:AS\s+)?(\w+))?\s+ON\s+([\w.`"]+\s*=\s*[\w.`"]+)/gi
      let joinMatch
      while ((joinMatch = joinTableRegex.exec(sql)) !== null) {
        const joinTable = joinMatch[1]
        const joinAlias = joinMatch[2] || joinTable
        const onCondition = joinMatch[3]

        // 注册别名
        aliasMap[joinAlias.toLowerCase()] = joinTable
        aliasMap[joinTable.toLowerCase()] = joinTable

        // 4. 解析 ON 条件：alias1.col1 = alias2.col2
        const onParts = onCondition.split('=').map(p => p.trim().replace(/[`"]/g, ''))
        if (onParts.length === 2) {
          const leftParts = onParts[0].split('.')
          const rightParts = onParts[1].split('.')

          // 格式应为 alias.column 或 table.column
          if (leftParts.length === 2 && rightParts.length === 2) {
            const leftAlias = leftParts[0].toLowerCase()
            const rightAlias = rightParts[0].toLowerCase()
            const leftCol = leftParts[1]
            const rightCol = rightParts[1]

            const leftTable = aliasMap[leftAlias] || leftParts[0]
            const rightTable = aliasMap[rightAlias] || rightParts[0]

            // 判断哪边是子表（引用方），哪边是主表（被引用方）
            // 通常 JOIN 的目标表（joinTable）是被引用的主表
            let childTable, childColumn, parentTable, parentColumn
            if (rightTable.toLowerCase() === joinTable.toLowerCase()) {
              // 右侧是 JOIN 进来的表 → 主表，左侧是子表
              childTable = leftTable
              childColumn = leftCol
              parentTable = rightTable
              parentColumn = rightCol
            } else {
              // 默认左侧是子表
              childTable = leftTable
              childColumn = leftCol
              parentTable = rightTable
              parentColumn = rightCol
            }

            const isValid = childTable && childColumn && parentTable && parentColumn
            results.push({
              row: rowNum++,
              childTable: childTable,
              childColumn: childColumn,
              parentTable: parentTable,
              parentColumn: parentColumn,
              relationType: '一对多',
              status: isValid ? 'VALID' : 'INVALID',
              message: isValid ? 'JOIN ON 条件识别' : 'ON 条件解析不完整'
            })
          }
        }
      }

      return results
    },

    /**
     * 全选有效行
     */
    selectAllValid() {
      if (this.$refs.previewTable) {
        this.preview.details.forEach((row, index) => {
          if (row.status === 'VALID') {
            this.$refs.previewTable.setCheckboxRow(this.preview.details[index], true)
          }
        })
        this.selectedRows = this.preview.details.filter(r => r.status === 'VALID')
      }
    },

    /**
     * 取消全选
     */
    clearSelection() {
      if (this.$refs.previewTable) {
        this.$refs.previewTable.clearCheckboxRow()
      }
      this.selectedRows = []
    },

    /**
     * 复选框变更处理
     */
    handleCheckboxChange() {
      if (this.$refs.previewTable) {
        this.selectedRows = this.$refs.previewTable.getCheckboxRecords()
      }
    },

    /**
     * 确认导入选中的关系
     * 通过 schemaService 查找表所属表空间，再调用 relationService.add 逐条持久化
     * 导入的关系状态为 PENDING（待审查），来源标记为 SQL_RECOGNITION
     * Mock 模式下不调用后端接口，仅模拟导入成功
     */
    async confirmImport() {
      if (this.selectedRows.length === 0) {
        this.$message.warning('请至少选择一条关系')
        return
      }

      this.importing = true
      try {
        // Mock 模式：跳过后端调用，直接模拟导入成功
        if (USE_MOCK_DATA) {
          const count = this.selectedRows.length
          this.$message.success(`成功导入 ${count} 条关系（状态：待审查）`)
          this.$emit('detect-success', { successCount: count, failCount: 0 })
          this.handleCancel()
          return
        }

        // 1. 拉取全量表列表，构建 表名 -> 表空间 映射
        const allTables = await schemaService.getAllTables()
        const tableSpaceMap = {}
        allTables.forEach(t => {
          if (t.tableName) {
            tableSpaceMap[t.tableName.toUpperCase()] = t.tablespace
          }
        })

        // 2. 逐条查找表空间并调用新增接口
        let successCount = 0
        let failCount = 0
        for (const row of this.selectedRows) {
          const childTablespace = tableSpaceMap[(row.childTable || '').toUpperCase()] || ''
          const parentTablespace = tableSpaceMap[(row.parentTable || '').toUpperCase()] || ''

          try {
            await relationService.add({
              childTablespace,
              childTable: row.childTable,
              childColumn: row.childColumn,
              parentTablespace,
              parentTable: row.parentTable,
              parentColumn: row.parentColumn,
              relationType: row.relationType || '',
              description: 'SQL 识别导入',
              status: 'PENDING',
              source: 'SQL_RECOGNITION',
              confidence: 0.8
            })
            successCount++
          } catch (e) {
            failCount++
          }
        }

        // 3. 提示导入结果
        if (failCount === 0) {
          this.$message.success(`成功导入 ${successCount} 条关系（状态：待审查）`)
        } else if (successCount === 0) {
          this.$message.error(`导入失败，共 ${failCount} 条`)
        } else {
          this.$message.warning(`导入完成：成功 ${successCount} 条，失败 ${failCount} 条`)
        }

        // 4. 通知父组件刷新列表
        if (successCount > 0) {
          relationService.refresh()
          this.$emit('detect-success', { successCount, failCount })
        }
        this.handleCancel()
      } catch (e) {
        this.$message.error('导入失败：' + (e.message || '未知错误'))
      } finally {
        this.importing = false
      }
    },

    /**
     * 取消/关闭弹窗，重置状态
     */
    handleCancel() {
      this.preview = null
      this.selectedRows = []
      this.sqlText = ''
      this.$emit('update:visible', false)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

/* SQL 输入区 */
.sql-input-section {
  margin-bottom: @space-md;

  .input-hint {
    display: flex;
    align-items: center;
    padding: @space-sm @space-md;
    background: @brand-primary-light;
    border-radius: 4px;
    margin-bottom: @space-sm;
    font-size: @font-size-sm;
    color: @brand-primary;

    .anticon {
      margin-right: @space-xs;
    }
  }

  .sql-textarea {
    font-family: @font-family-data;
    font-size: @font-size-sm;
  }

  .input-actions {
    display: flex;
    align-items: center;
    gap: @space-sm;
    margin-top: @space-sm;
    justify-content: flex-end;
  }
}

/* 预览结果区 */
.preview-section {
  margin-top: @space-lg;

  .select-actions {
    margin-left: @space-md;
  }

  .confirm-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: @space-sm;
    margin-top: @space-md;
    padding-top: @space-md;
    border-top: 1px solid @border-color-split;

    .selected-info {
      margin-right: auto;
      font-size: @font-size-sm;
      color: @text-color-secondary;
    }
  }
}
</style>
