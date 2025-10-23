<script lang="ts" setup>
import type { ITable } from '@lark-base-open/js-sdk'
import { getAllTables, getCellValue, getCellString, getCurrentSelection, onSelectionChange, onCellChange } from '@/utils/bitable'
import { renderMarkdown, extractTextFromCell } from '@/utils/markdown'
import 'highlight.js/styles/github-dark.css'

const { t } = useI18n()
const message = useMessage()

const loading = ref(false)
const tables = ref<any[]>([])
const selectedTableId = ref<string | null>(null)
// 仅用于读取选中单元格，绝不主动加载字段
const selectedFieldId = ref<string | null>(null)
const selectedRecordId = ref<string | null>(null)

const currentTable = shallowRef<ITable | null>(null)
const cellContent = ref('')
const renderedHtml = ref('')
const showRaw = ref(false)
const hasError = ref(false)
const errorMessage = ref('')
const feishuReady = ref(false)
// 调试状态一行提示
const debugLine = ref('')
// 多方法探测结果
interface ProbeResult { method: string; ok: boolean; text?: string; textLen: number; rawType?: string; error?: string }
const probeResults = ref<ProbeResult[]>([])

// 元信息诊断
const fieldCount = ref<number | null>(null)
const hasFieldId = ref<boolean | null>(null)
const fieldMetaErr = ref<string | null>(null)
const recordCount = ref<number | null>(null)
const hasRecordId = ref<boolean | null>(null)
const recordListErr = ref<string | null>(null)

// 构建时间（vite 在编译时注入）
 
const buildTime = __BUILD_TIME__ as string
const titleText = computed(() => `${t('app.title')} ${new Date(buildTime).toLocaleString()}`)
let unbindSelection: (() => void) | null = null
let unbindRecordModify: (() => void) | null = null

// 计算当前单元格编号（仅显示，不依赖字段元数据）
const baseId = ref<string | null>(null)
const tableIdShown = ref<string | null>(null)

const cellIdText = computed(() => {
  const r = selectedRecordId.value || '-'
  const f = selectedFieldId.value || '-'
  return `${t('viewer.cellId')}: ${r} / ${f}`
})

const appLine = computed(() => `baseId=${baseId.value || '-'}  tableId=${tableIdShown.value || '-'}`)

const short = (s: string, n = 200) => (s && s.length > n ? `${s.slice(0, n)}...` : s || '')
const rawSummary = (v: any) => {
  if (v == null) return 'null'
  if (typeof v === 'string') return `string:${v.length}`
  if (Array.isArray(v)) return `array:${v.length}`
  return 'object'
}

// 诊断文本：判断“未获取值/获取但未显示/已获取并显示”
const diagnosisText = computed(() => {
  if (!probeResults.value.length) return '未检测'
  const firstOk = probeResults.value.find(r => r.ok && r.textLen > 0)
  if (firstOk) return `已获取并渲染（${firstOk.method}）`
  const valueNonNull = probeResults.value.some(r => /getCellValue/.test(r.method) && r.rawType && r.rawType !== 'null')
  if (valueNonNull) return '已获取原始值但未正确解析（请看下方 raw 类型与预览）'
  return '未获取到任何值（可能是 fieldId/recordId 不匹配或权限/筛选导致）'
})

// 加载表格列表
async function loadTables() {
  loading.value = true
  hasError.value = false
  try {
    const tableList = await getAllTables()
    
    if (tableList.length === 0) {
      hasError.value = true
      errorMessage.value = t('viewer.noTable')
      return
    }
    
    tables.value = tableList.map(t => ({
      label: t.name,
      value: t.id,
    }))
    
    // 自动选择第一个表格（仅在宿主未提供时兜底）
    if (tables.value.length > 0 && !selectedTableId.value) {
      selectedTableId.value = tables.value[0].value
      await onTableChange(selectedTableId.value)
    }
  } catch (err) {
    hasError.value = true
    errorMessage.value = t('error.loadTableFailed')
    message.error(t('error.loadTableFailed'))
    console.error('Load tables error:', err)
  } finally {
    loading.value = false
  }
}

// 表格改变（不再加载记录列表）
async function onTableChange(tableId: string) {
  if (!tableId) return

  loading.value = true
  hasError.value = false

  // 解绑上一次的记录监听
  if (unbindRecordModify) {
    try { unbindRecordModify() } catch {}
    unbindRecordModify = null
  }

  // 清空之前的选择
  selectedFieldId.value = null
  selectedRecordId.value = null
  cellContent.value = ''
  renderedHtml.value = ''
  probeResults.value = []

  try {
    // 优先用 getTableById，兼容性更好
    try {
      currentTable.value = markRaw(await (bitable.base as any).getTableById(tableId))
    } catch {
      currentTable.value = markRaw(await bitable.base.getTable(tableId))
    }
    if (!currentTable.value) {
      hasError.value = true
      errorMessage.value = t('error.loadTableFailed')
      return
    }

    // 订阅记录变化，自动刷新
    unbindRecordModify = onCellChange(currentTable.value, () => {
      loadCellContent()
    })

    await loadRecords()
  } catch (err) {
    // 使用轻量提示，不占用页面空间
    message.error(t('error.loadRecordFailed'))
    console.error('Load table change error:', err)
  } finally {
    loading.value = false
  }
}

// 不再主动加载记录列表，完全依赖宿主选择
async function loadRecords() {
  await loadCellContent()
}

// 加载单元格内容
async function resolveFieldIdForRecord(): Promise<string | null> {
  if (!currentTable.value || !selectedRecordId.value) return null
  // 仅从宿主选择获取 fieldId；若没有，提示用户点击单元格
  try {
    const sel = await getCurrentSelection()
    if (sel?.fieldId) return sel.fieldId
  } catch {}
  return null
}

async function loadCellContent() {
  if (!currentTable.value) {
    // 尝试强制按当前选择重绑表
    const sel = await getCurrentSelection()
    if (sel) await rebindTableFromSelection(sel)
  }

  if (!currentTable.value || !selectedRecordId.value) {
    debugLine.value = `waiting: table=${!!currentTable.value}, record=${!!selectedRecordId.value}`
    return
  }

  // 若未指定字段，尝试仅从宿主选择推断
  if (!selectedFieldId.value) {
    const picked = await resolveFieldIdForRecord()
    if (picked) selectedFieldId.value = picked
  }

  // 若依旧没有字段，直接提示“请点击单元格”，并结束 loading
  if (!selectedFieldId.value) {
    renderedHtml.value = `<p style=\"color: #999;\">${t('viewer.pleaseClickCell')}</p>`
    debugLine.value = `selection ok, fieldId missing`
    loading.value = false
    return
  }

  loading.value = true
  probeResults.value = []
  try {
    // 验证记录与字段是否存在（同时拉取列表进行二次确认）
    let recOk = true, fieldOk = true
    const selectionForView = await getCurrentSelection().catch(() => null)
    const viewId = (selectionForView as any)?.viewId
    try { await ((currentTable.value as any).getRecord?.(selectedRecordId.value) ?? (currentTable.value as any).getRecordById?.(selectedRecordId.value)) } catch { recOk = false }
    try { await (currentTable.value as any).getFieldMetaById?.(selectedFieldId.value) } catch { fieldOk = false }

    try {
      const metas = await currentTable.value.getFieldMetaList()
      fieldCount.value = metas?.length ?? 0
      hasFieldId.value = !!metas?.some(m => m.id === selectedFieldId.value)
      fieldMetaErr.value = null
    } catch (e: any) { fieldCount.value = null; hasFieldId.value = null; fieldMetaErr.value = String(e) }
    try {
      const ids = await currentTable.value.getRecordIdList()
      recordCount.value = ids?.length ?? 0
      hasRecordId.value = !!ids?.includes(selectedRecordId.value)
      recordListErr.value = null
    } catch (e: any) { recordCount.value = null; hasRecordId.value = null; recordListErr.value = String(e) }

    debugLine.value = `fetching: r=${selectedRecordId.value}, f=${selectedFieldId.value}, recOk=${recOk}, fieldOk=${fieldOk}`

    // 方法 1：table.getCellValue(fieldId, recordId)
    try {
      const raw = await getCellValue(currentTable.value, selectedFieldId.value, selectedRecordId.value)
      const text = extractTextFromCell(raw)
      probeResults.value.push({ method: 'table.getCellValue(fieldId, recordId)', ok: !!text, text, textLen: text?.length || 0, rawType: rawSummary(raw) })
    } catch (e: any) {
      probeResults.value.push({ method: 'table.getCellValue(fieldId, recordId)', ok: false, textLen: 0, error: String(e) })
    }

    // 方法 2：table.getCellString(fieldId, recordId)
    try {
      const s = await getCellString(currentTable.value, selectedFieldId.value, selectedRecordId.value)
      probeResults.value.push({ method: 'table.getCellString(fieldId, recordId)', ok: !!s, text: s || '', textLen: s?.length || 0, rawType: 'string' })
    } catch (e: any) {
      probeResults.value.push({ method: 'table.getCellString(fieldId, recordId)', ok: false, textLen: 0, error: String(e) })
    }

    // 方法 2b：table.getCellValue(recordId, fieldId)（逆序探测，仅用于诊断）
    try {
      const rawSwap = await (currentTable.value as any).getCellValue?.(selectedRecordId.value, selectedFieldId.value)
      const textSwap = extractTextFromCell(rawSwap)
      probeResults.value.push({ method: 'table.getCellValue(recordId, fieldId) [swap]', ok: !!textSwap, text: textSwap, textLen: textSwap?.length || 0, rawType: rawSummary(rawSwap) })
    } catch (e: any) {
      probeResults.value.push({ method: 'table.getCellValue(recordId, fieldId) [swap]', ok: false, textLen: 0, error: String(e) })
    }

    // 方法 2c：table.getCellString(recordId, fieldId)（逆序探测，仅用于诊断）
    try {
      const sSwap = await (currentTable.value as any).getCellString?.(selectedRecordId.value, selectedFieldId.value)
      probeResults.value.push({ method: 'table.getCellString(recordId, fieldId) [swap]', ok: !!sSwap, text: sSwap || '', textLen: sSwap?.length || 0, rawType: 'string' })
    } catch (e: any) {
      probeResults.value.push({ method: 'table.getCellString(recordId, fieldId) [swap]', ok: false, textLen: 0, error: String(e) })
    }

    // 获取 field 对象
    let fieldObj: any = null
    try { fieldObj = await (currentTable.value as any).getField?.(selectedFieldId.value) } catch {}
    if (!fieldObj && (currentTable.value as any).getFieldById) {
      try { fieldObj = await (currentTable.value as any).getFieldById(selectedFieldId.value) } catch {}
    }
    if (fieldObj) {
      // 方法 3：field.getCellValue(recordId)
      try {
        const raw = await fieldObj.getCellValue(selectedRecordId.value)
        const text = extractTextFromCell(raw)
        probeResults.value.push({ method: 'field.getCellValue(recordId)', ok: !!text, text, textLen: text?.length || 0, rawType: rawSummary(raw) })
      } catch (e: any) {
        probeResults.value.push({ method: 'field.getCellValue(recordId)', ok: false, textLen: 0, error: String(e) })
      }
      // 方法 4：field.getCellString(recordId)
      try {
        const s = await fieldObj.getCellString(selectedRecordId.value)
        probeResults.value.push({ method: 'field.getCellString(recordId)', ok: !!s, text: s || '', textLen: s?.length || 0, rawType: 'string' })
      } catch (e: any) {
        probeResults.value.push({ method: 'field.getCellString(recordId)', ok: false, textLen: 0, error: String(e) })
      }
    }

    // 获取 record 对象
    let recordObj: any = null
    try { recordObj = await (currentTable.value as any).getRecord?.(selectedRecordId.value) } catch {}
    if (!recordObj && (currentTable.value as any).getRecordById) {
      try { recordObj = await (currentTable.value as any).getRecordById(selectedRecordId.value) } catch {}
    }
    if (recordObj) {
      // 方法 5：record.getCellValue(fieldId)
      try {
        const raw = await recordObj.getCellValue(selectedFieldId.value)
        const text = extractTextFromCell(raw)
        probeResults.value.push({ method: 'record.getCellValue(fieldId)', ok: !!text, text, textLen: text?.length || 0, rawType: rawSummary(raw) })
      } catch (e: any) {
        probeResults.value.push({ method: 'record.getCellValue(fieldId)', ok: false, textLen: 0, error: String(e) })
      }
      // 方法 6：record.getCellString(fieldId)
      try {
        const s = await recordObj.getCellString(selectedFieldId.value)
        probeResults.value.push({ method: 'record.getCellString(fieldId)', ok: !!s, text: s || '', textLen: s?.length || 0, rawType: 'string' })
      } catch (e: any) {
        probeResults.value.push({ method: 'record.getCellString(fieldId)', ok: false, textLen: 0, error: String(e) })
      }
    }

    // 方法 7：getRecords 批量读取并从 fields 映射提取
    try {
      const resp: any = await (currentTable.value as any).getRecords?.({ pageSize: 5000, viewId })
      const list = resp?.records || []
      const rec = list.find((r: any) => r?.recordId === selectedRecordId.value)
      const raw = rec?.fields?.[selectedFieldId.value]
      const text = extractTextFromCell(raw)
      probeResults.value.push({ method: 'getRecords().records[recId].fields[fieldId]', ok: !!text, text, textLen: text?.length || 0, rawType: rawSummary(raw) })
    } catch (e: any) {
      probeResults.value.push({ method: 'getRecords().records[recId].fields[fieldId]', ok: false, textLen: 0, error: String(e) })
    }

    // 选择最佳结果：按上述顺序选择首个非空文本
    const best = probeResults.value.find(r => r.ok && r.textLen > 0)
    if (best?.text) {
      cellContent.value = best.text
    } else {
      // 若无文本，尝试将最早一个有原始值摘要的方法的内容回退为 JSON（需重新读取一遍 table.getCellValue）
      try {
        const raw = await getCellValue(currentTable.value, selectedFieldId.value, selectedRecordId.value)
        if (raw != null) {
          cellContent.value = typeof raw === 'string' ? raw : JSON.stringify(raw)
        }
      } catch {}
    }

    if (cellContent.value) {
      renderedHtml.value = renderMarkdown(cellContent.value)
    } else {
      renderedHtml.value = `<p style=\"color: #999;\">${t('viewer.noContent')}</p>`
    }
  } catch (err) {
    message.error(t('error.loadContentFailed'))
    debugLine.value = `error: ${(err as Error).message || err}`
    console.error(err)
  } finally {
    loading.value = false
  }
}

// 复制代码
async function copyCode() {
  try {
    await navigator.clipboard.writeText(cellContent.value)
    message.success(t('viewer.copied'))
  } catch (err) {
    message.error(t('viewer.copyFailed'))
    console.error(err)
  }
}

// 刷新
function refresh() {
  loadCellContent()
}

// 检测是否在飞书环境（避免在普通浏览器中长时间等待）
async function ensureFeishuEnv(timeoutMs = 1500) {
  try {
    await Promise.race([
      bitable.bridge.getLanguage(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs)),
    ])
    feishuReady.value = true
    return true
  } catch {
    feishuReady.value = false
    hasError.value = true
    errorMessage.value = t('error.notInFeishu')
    return false
  }
}

async function rebindTableFromSelection(sel: any) {
  // 优先按 tableId 获取；失败时退回 activeTable
  let rebound = 'none'
  try {
    if (sel?.tableId) {
      try {
        currentTable.value = markRaw(await bitable.base.getTable(sel.tableId))
        selectedTableId.value = sel.tableId
        rebound = 'byId'
      } catch (e) {
        // ignore
      }
    }
    if (!currentTable.value) {
      currentTable.value = markRaw(await bitable.base.getActiveTable())
      rebound = currentTable.value ? 'active' : 'none'
    }
  } catch {}
  tableIdShown.value = sel?.tableId ?? tableIdShown.value
  return rebound
}

async function applySelectionFromHost() {
  const sel = await getCurrentSelection()
  if (!sel) { debugLine.value = 'no selection'; return }
  const rebound = await rebindTableFromSelection(sel)
  debugLine.value = `sel: t=${sel.tableId || '-'} r=${sel.recordId || '-'} f=${sel.fieldId || '-'} rebind=${rebound}`

  // 仅根据宿主设置字段
  if (sel.fieldId) {
    selectedFieldId.value = sel.fieldId
  }
  // 记录选择
  if (sel.recordId) {
    selectedRecordId.value = sel.recordId
  }
  baseId.value = sel.baseId ?? null
  await loadCellContent()
}

// 初始化
onMounted(async () => {
  const ok = await ensureFeishuEnv()
  if (ok) {
    await loadTables()
    await applySelectionFromHost()
    // 订阅选择变化
    unbindSelection = onSelectionChange(() => {
      applySelectionFromHost()
    })
  }
})

onBeforeUnmount(() => {
  if (unbindSelection) unbindSelection()
})

// 监听字段和记录变化（字段仅由宿主选择驱动）
watch(selectedFieldId, () => {
  if (selectedFieldId.value) {
    loadCellContent()
  }
})

watch(selectedRecordId, () => {
  if (selectedRecordId.value) {
    loadCellContent()
  }
})

// 移除记录下拉
</script>

<template>
  <div class="markdown-viewer">
    <n-spin :show="loading">
      <n-space vertical :size="16">
        <!-- 错误提示（收敛为一行小字） -->
        <n-text v-if="hasError" type="warning" style="font-size:12px;">{{ errorMessage }}</n-text>
        
        <!-- 控制面板 -->
        <n-card :title="titleText" size="small">
          <n-space vertical :size="12">
            <!-- 当前单元格编号展示 -->
            <n-text depth="3">{{ cellIdText }}</n-text>
            <n-text depth="3" style="font-size:12px; color:#999;">{{ appLine }}</n-text>
            <!-- 状态一行 -->
            <n-text depth="3" style="font-size:12px; color:#999;">{{ debugLine }}</n-text>

            <n-space>
              <n-button type="primary" size="small" @click="refresh">{{ t('viewer.refresh') }}</n-button>
              <n-button size="small" @click="copyCode" :disabled="!cellContent">{{ t('viewer.copyCode') }}</n-button>
              <n-button size="small" @click="showRaw = !showRaw">{{ showRaw ? t('viewer.preview') : t('viewer.rawContent') }}</n-button>
            </n-space>
            <n-text depth="3" style="font-size:12px; color:#4d90fe;">诊断：{{ diagnosisText }}</n-text>
          </n-space>
        </n-card>
        
        <!-- 内容显示区域 -->
        <n-card size="small">
          <div v-if="showRaw" class="raw-content">
            <pre>{{ cellContent || t('viewer.noContent') }}</pre>
          </div>
          <div 
            v-else 
            class="markdown-content" 
            v-html="renderedHtml"
          />
        </n-card>

        <!-- 多方法探测结果展示 -->
        <n-card size="small" :title="'调试：多种读取方法临时结果'">
          <n-space vertical :size="8">
            <n-text depth="3" style="font-size:12px;">字段: count={{ fieldCount ?? '-' }}, hasFieldId={{ hasFieldId === null ? '-' : hasFieldId }}<span v-if="fieldMetaErr" style="color:#c00;"> ｜ err: {{ fieldMetaErr }}</span></n-text>
            <n-text depth="3" style="font-size:12px;">记录: count={{ recordCount ?? '-' }}, hasRecordId={{ hasRecordId === null ? '-' : hasRecordId }}<span v-if="recordListErr" style="color:#c00;"> ｜ err: {{ recordListErr }}</span></n-text>
            <template v-if="probeResults.length">
              <n-space vertical :size="8">
                <div v-for="(r, idx) in probeResults" :key="idx" style="border-bottom:1px dashed #eee; padding-bottom:8px;">
                  <n-text strong>{{ r.method }}</n-text>
                  <div style="font-size:12px; color:#666; margin-top:4px;">
                    <span>ok={{ r.ok ? 'true' : 'false' }}</span>
                    <span style="margin-left:12px;">textLen={{ r.textLen }}</span>
                    <span style="margin-left:12px;">raw={{ r.rawType || '-' }}</span>
                  </div>
                  <div v-if="r.error" style="color:#c00; font-size:12px;">err: {{ r.error }}</div>
                  <div v-if="r.text" style="white-space:pre-wrap; font-size:12px; color:#333;">{{ short(r.text, 180) }}</div>
                </div>
              </n-space>
            </template>
            <template v-else>
              <n-text depth="3" style="font-size:12px;">暂无结果</n-text>
            </template>
          </n-space>
        </n-card>
      </n-space>
    </n-spin>
  </div>
</template>

<style scoped>
.markdown-viewer {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.raw-content {
  padding: 16px;
  background-color: #f5f5f5;
  border-radius: 4px;
  overflow-x: auto;
}

.raw-content pre {
  margin: 0;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-wrap: break-word;
}

.markdown-content {
  padding: 16px;
  font-size: 15px;
  line-height: 1.8;
}

.markdown-content :deep(pre) {
  margin: 16px 0;
  padding: 16px;
  border-radius: 6px;
  overflow-x: auto;
}

.markdown-content :deep(code) {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 14px;
}

.markdown-content :deep(p) {
  margin: 8px 0;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4),
.markdown-content :deep(h5),
.markdown-content :deep(h6) {
  margin: 20px 0 12px;
  font-weight: 600;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  padding-left: 24px;
  margin: 8px 0;
}

.markdown-content :deep(blockquote) {
  border-left: 4px solid #ddd;
  padding-left: 16px;
  margin: 16px 0;
  color: #666;
}

.markdown-content :deep(table) {
  border-collapse: collapse;
  width: 100%;
  margin: 16px 0;
}

.markdown-content :deep(table th),
.markdown-content :deep(table td) {
  border: 1px solid #ddd;
  padding: 8px 12px;
  text-align: left;
}

.markdown-content :deep(table th) {
  background-color: #f5f5f5;
  font-weight: 600;
}
</style>
