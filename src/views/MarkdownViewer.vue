<script lang="ts" setup>
import type { ITable } from '@lark-base-open/js-sdk'
import { getAllTables, getCellValue, getCellString, getCurrentSelection, onSelectionChange, onCellChange } from '@/utils/bitable'
import { renderMarkdown, renderMarkdownFull, extractTextFromCell } from '@/utils/markdown'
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
const fullPreview = ref(false)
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

// 标题：显示“应用名 + 版本号”
const appVersion = 'v2.0'
const titleText = computed(() => `${t('app.title')}${appVersion}`)
let unbindSelection: (() => void) | null = null
let unbindRecordModify: (() => void) | null = null

// 计算当前单元格编号（仅显示，不依赖字段元数据）
const baseId = ref<string | null>(null)
const tableIdShown = ref<string | null>(null)

const rawSummary = (v: any) => {
  if (v == null) return 'null'
  if (typeof v === 'string') return `string:${v.length}`
  if (Array.isArray(v)) return `array:${v.length}`
  return 'object'
}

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

// 复制代码（兼容飞书 WebView：先尝试 Clipboard API，失败则回退 execCommand）
async function copyCode() {
  const text = cellContent.value || ''
  if (!text) { message.error(t('viewer.copyFailed')); return }
  // 方式一：现代异步剪贴板
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text)
      message.success(t('viewer.copied'))
      return
    } catch (e) {
      // fallthrough to legacy
      console.warn('Clipboard API failed, fallback to execCommand', e)
    }
  }
  // 方式二：旧版回退（大多 WebView 仍支持）
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '0'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    if (ok) {
      message.success(t('viewer.copied'))
    } else {
      message.error(t('viewer.copyFailed'))
    }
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
async function ensureFeishuEnv(timeoutMs = 5000) {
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
      } catch {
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

const displayHtml = computed(() => {
  const src = cellContent.value
  return fullPreview.value ? renderMarkdownFull(src) : renderedHtml.value
})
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
            <n-space>
              <n-button type="primary" size="small" @click="refresh">{{ t('viewer.refresh') }}</n-button>
              <n-button size="small" @click="copyCode" :disabled="!cellContent">{{ t('viewer.copyCode') }}</n-button>
<n-button size="small" :type="fullPreview ? 'primary' : 'default'" @click="fullPreview = !fullPreview">{{ fullPreview ? t('viewer.litePreview') : t('viewer.fullPreview') }}</n-button>
            </n-space>
          </n-space>
        </n-card>
        
        <!-- 内容显示区域 -->
<n-card size="small">
          <div 
            :class="['markdown-content', fullPreview ? 'full' : 'lite']" 
            v-html="displayHtml"
          />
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


.markdown-content {
  padding: 16px;
  line-height: 1.8;
}

/* 精简预览：统一字号 */
.markdown-content.lite {
  font-size: 14px;
}
.markdown-content.lite :deep(pre) {
  font-size: 14px;
}

/* 全功能预览：不强制统一字号 */

.markdown-content :deep(pre) {
  margin: 16px 0;
  padding: 16px;
  border-radius: 6px;
  overflow-x: auto;
  font-size: 14px;
}

.markdown-content :deep(code) {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 14px;
}

.markdown-content :deep(p) {
  margin: 8px 0;
}

/* Lite: 标题与正文同字号，仅加粗并留白 */
.markdown-content.lite :deep(h1),
.markdown-content.lite :deep(h2),
.markdown-content.lite :deep(h3),
.markdown-content.lite :deep(h4),
.markdown-content.lite :deep(h5),
.markdown-content.lite :deep(h6) {
  font-size: 1em;
  margin: 18px 0 10px;
  font-weight: 600;
}

/* Full: 采用常见 Markdown 标题层级字号 */
.markdown-content.full :deep(h1) { font-size: 2em;   margin: 0.67em 0; font-weight: 700; }
.markdown-content.full :deep(h2) { font-size: 1.5em; margin: 0.83em 0; font-weight: 600; }
.markdown-content.full :deep(h3) { font-size: 1.17em;margin: 1em 0;   font-weight: 600; }
.markdown-content.full :deep(h4) { font-size: 1em;   margin: 1.33em 0; font-weight: 600; }
.markdown-content.full :deep(h5) { font-size: 0.83em;margin: 1.67em 0; font-weight: 600; }
.markdown-content.full :deep(h6) { font-size: 0.67em;margin: 2.33em 0; font-weight: 600; }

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
