import Dexie, { type Table } from 'dexie'
import type { Category, Comparison, Product, Settings } from '@/types'
import { seedCategories, seedProducts } from './seed'

class BiJiLinDB extends Dexie {
  categories!: Table<Category, string>
  products!: Table<Product, number>
  comparisons!: Table<Comparison, number>
  settings!: Table<Settings, number>

  constructor() {
    super('bijilin')
    this.version(1).stores({
      categories: 'id, name',
      products: '++id, categoryId, brand, model, updatedAt',
      comparisons: '++id, updatedAt',
      settings: '++id'
    })
  }
}

export const db = new BiJiLinDB()

export async function initDB() {
  if ((await db.categories.count()) === 0) {
    await db.categories.bulkAdd(seedCategories())
  }
  if ((await db.settings.count()) === 0) {
    await db.settings.add({ signature: '', showSignature: false, copyStyle: 'xhs' })
  }
  if ((await db.products.count()) === 0) {
    await db.products.bulkAdd(seedProducts())
  }
}

export async function getSettings(): Promise<Settings> {
  const s = await db.settings.toCollection().first()
  return s || { signature: '', showSignature: false, copyStyle: 'xhs' }
}
