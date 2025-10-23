import type { ITable, IFieldMeta, IRecord } from '@lark-base-open/js-sdk'

/**
 * 获取当前选中的表格
 */
export async function getActiveTable(): Promise<ITable | null> {
  try {
    const selection = await bitable.base.getSelection()
    if (selection?.tableId) {
      return await bitable.base.getTable(selection.tableId)
    }
    // 如果没有选中的表格，获取第一个表格
    const tableList = await bitable.base.getTableMetaList()
    if (tableList.length > 0) {
      return await bitable.base.getTable(tableList[0].id)
    }
    return null
  } catch (err) {
    console.error('Failed to get active table:', err)
    return null
  }
}

/** 获取当前选择（表格/视图/记录/字段） */
export async function getCurrentSelection(): Promise<{ baseId?: string | null; tableId?: string | null; viewId?: string | null; fieldId?: string | null; recordId?: string | null } | null> {
  try {
    const sel: any = await bitable.base.getSelection()
    if (!sel) return null
    const recordId = sel.recordId || (Array.isArray(sel.recordIdList) ? sel.recordIdList[0] : undefined) || (Array.isArray(sel.recordIds) ? sel.recordIds[0] : undefined)
    const fieldId = sel.fieldId || (Array.isArray(sel.fieldIdList) ? sel.fieldIdList[0] : undefined) || (Array.isArray(sel.fieldIds) ? sel.fieldIds[0] : undefined)
    return { baseId: sel.baseId, tableId: sel.tableId, viewId: sel.viewId, fieldId, recordId }
  } catch (err) {
    console.error('Failed to get selection:', err)
    return null
  }
}

/** 订阅选择变化（点击单元格时触发） */
export function onSelectionChange(callback: (sel: any) => void) {
  // 某些 SDK 版本事件形态不同，这里统一以 getSelection 读取最新态
  const off = bitable.base.onSelectionChange(async () => {
    try {
      const sel = await bitable.base.getSelection()
      callback(sel)
    } catch (err) {
      console.error('onSelectionChange error:', err)
    }
  })
  return off
}

/**
 * 获取所有表格列表
 */
export async function getAllTables() {
  try {
    return await bitable.base.getTableMetaList()
  } catch (err) {
    console.error('Failed to get table list:', err)
    return []
  }
}

/**
 * 获取表格的所有字段
 */
export async function getTableFields(table: ITable): Promise<IFieldMeta[]> {
  try {
    return await table.getFieldMetaList()
  } catch (err) {
    console.error('Failed to get fields:', err)
    return []
  }
}

/**
 * 获取表格的所有记录
 */
export async function getTableRecords(table: ITable): Promise<IRecord[]> {
  try {
    const recordList = await table.getRecords({
      pageSize: 5000,
    })
    return recordList.records || []
  } catch (err) {
    console.error('Failed to get records:', err)
    return []
  }
}

/**
 * 获取单元格纯文本（优先推荐）
 */
export async function getCellString(
  table: ITable,
  fieldId: string,
  recordId: string
): Promise<string | null> {
  try {
    // 官方签名：table.getCellString(fieldId, recordId)
    return await (table as any).getCellString(fieldId, recordId)
  } catch (err) {
    console.error('Failed to get cell string:', err)
    return null
  }
}

/**
 * 获取单元格原始值
 */
export async function getCellValue(
  table: ITable,
  fieldId: string,
  recordId: string
): Promise<any> {
  try {
    // 官方签名：table.getCellValue(fieldId, recordId)
    return await (table as any).getCellValue(fieldId, recordId)
  } catch (err) {
    console.error('Failed to get cell value:', err)
    return null
  }
}

/**
 * 监听单元格变化
 */
export function onCellChange(
  table: ITable,
  callback: (event: any) => void
) {
  return table.onRecordModify((event) => {
    callback(event)
  })
}
