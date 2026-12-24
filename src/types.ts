export type FieldType = 'number' | 'text'
export type BestDir = 'up' | 'down' | null

export interface FieldDef {
  key: string
  label: string
  type: FieldType
  unit?: string
  /** 最优方向：up 越大越好，down 越小越好，null/undefined 不参与比较 */
  dir?: BestDir
  /** 是否在对比台/导出中隐藏（false 或 undefined 表示显示） */
  hidden?: boolean
}

export interface GroupDef {
  key: string
  label: string
  fields: FieldDef[]
}

export interface Category {
  id: string
  name: string
  builtin: boolean
  groups: GroupDef[]
  createdAt: number
}

export type ParamValue = number | string | null

export interface Product {
  id?: number
  categoryId: string
  brand: string
  model: string
  price?: number | null
  releaseDate?: string
  image?: string
  values: Record<string, ParamValue>
  /** 推荐人群，如「拍照党」 */
  recommend?: string
  note?: string
  source?: string
  createdAt: number
  updatedAt: number
}

export interface Comparison {
  id?: number
  title: string
  categoryId: string
  productIds: number[]
  annotations: Record<string, Record<string, string>>
  note?: string
  createdAt: number
  updatedAt: number
}

export interface Settings {
  id?: number
  signature: string
  showSignature: boolean
  copyStyle: 'xhs' | 'plain'
}

export interface TechItem {
  slug: string
  name: string
  url?: string
}
