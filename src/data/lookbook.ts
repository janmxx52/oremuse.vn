export type ProductIds = [string, string, string]

export type Model = {
  id: string
  name: string
  image: string
  productIds: ProductIds
  outfit: string
  skin: string
}

export type Product = {
  id: string
  name: string
  price: string
  image: string
  category: string
}

export type Look = {
  number: string
  title: string
  description: string
  model: Model
}

export const products: Product[] = [
  { id: 'p01', name: 'FEATHER JACKET', price: '$2,900', image: 'public/images/products/ao-01.png.png', category: 'OUTERWEAR' },
  { id: 'p02', name: 'SATIN WIDE LEG TROUSERS', price: '$1,450', image: 'public/images/products/vay-01.png.png', category: 'TROUSERS' },
  { id: 'p03', name: 'PLEATED DRESS', price: '$2,200', image: 'public/images/products/c27ae755-6f3a-407b-96ea-8b471981f5e9.png', category: 'DRESS' },
  { id: 'p04', name: 'GOLD WAIST BELT', price: '$420', image: '/images/products/dress-02.png', category: 'ACCESSORIES' },
  { id: 'p05', name: 'SATIN TRENCH DRESS', price: '$2,350', image: 'public/images/products/c27ae755-6f3a-407b-96ea-8b471981f5e9.png', category: 'DRESS' },
  { id: 'p06', name: 'TOP HANDLE BAG', price: '$980', image: 'public/images/products/1b9fff02-39e9-4f39-b295-9e7f9c2ea4b6.png', category: 'BAGS' },
  { id: 'p07', name: 'BILLOW SLEEVE BLOUSE', price: '$860', image: 'public/images/products/bb25b872-66bb-4a4e-9ac4-269a43b69130.png', category: 'TOPS' },
  { id: 'p08', name: 'TIE WAIST TROUSERS', price: '$740', image: 'public/images/products/f4e5d7bf-4e3a-40c2-8419-27a9874c6b66.png', category: 'TROUSERS' },
  { id: 'p09', name: 'POWDER LONG COAT', price: '$1,980', image: 'public/images/products/c27ae755-6f3a-407b-96ea-8b471981f5e9.png', category: 'OUTERWEAR' },
  { id: 'p10', name: 'IVORY STRAIGHT TROUSERS', price: '$690', image: 'public/images/products/bb25b872-66bb-4a4e-9ac4-269a43b69130.png', category: 'TROUSERS' },
  { id: 'p11', name: 'SCULPTED RUFFLE TOP', price: '$1,120', image: 'public/images/products/c27ae755-6f3a-407b-96ea-8b471981f5e9.png', category: 'TOPS' },
  { id: 'p12', name: 'PLEATED MAXI SKIRT', price: '$1,340', image: 'public/images/products/1b9fff02-39e9-4f39-b295-9e7f9c2ea4b6.png', category: 'SKIRTS' },
  { id: 'p13', name: 'RUNWAY PIECE 13', price: 'DM TO ORDER', image: 'public/images/products/072b16a4-8157-413f-8b95-b83b54a672b7.png', category: 'TOPS' },
  { id: 'p14', name: 'RUNWAY PIECE 14', price: 'DM TO ORDER', image: 'public/images/products/8cbe4861-1868-498d-a5b5-41d16836499d.png', category: 'SKIRTS' },
  { id: 'p15', name: 'RUNWAY PIECE 15', price: 'DM TO ORDER', image: 'public/images/products/c27ae755-6f3a-407b-96ea-8b471981f5e9.png', category: 'OUTERWEAR' },
  { id: 'p16', name: 'RUNWAY PIECE 16', price: 'DM TO ORDER', image: 'public/images/products/6647c694-1171-43d8-bdac-0d8e97e21871.png', category: 'DRESS' },
  { id: 'p17', name: 'RUNWAY PIECE 17', price: 'DM TO ORDER', image: 'public/images/products/4f7ce1c4-2b9b-41f7-9de3-4f5a09fca2c0.png', category: 'TROUSERS' },
  { id: 'p18', name: 'RUNWAY PIECE 18', price: 'DM TO ORDER', image: 'public/images/products/244906c1-37b6-4237-96ee-1170558b8e0b.png', category: 'BAGS' },
]

const model = (id: string, outfit: string, productIds: ProductIds): Model => ({
  id,
  name: `MODEL ${id.slice(-2)}`,
  image: `/images/models/${id}.png`,
  productIds,
  outfit,
  skin: '#c4a58e',
})

export const runwayModels: Model[] = [
  model('model-15', '#e6c7c2', ['p01', 'p02', 'p03']),
  model('model-16', '#9cab9a', ['p04', 'p05', 'p06']),
  model('model-17', '#f1e9dc', ['p07', 'p08', 'p09']),
  model('model-18', '#d2c3ba', ['p10', 'p11', 'p12']),
  model('model-19', '#c6d6dc', ['p13', 'p14', 'p15']),
  model('model-20', '#a9b1ba', ['p16', 'p17', 'p18']),
]

export const looks: Look[] = runwayModels.map((activeModel, index) => ({
  number: String(15 + index),
  title: activeModel.name,
  description: `A considered edit for ${activeModel.name.toLowerCase()}.`,
  model: activeModel,
}))

const productsById = new Map(products.map((product) => [product.id, product]))

export const productsForModel = (currentModel: Model): [Product, Product, Product] => {
  const linked = currentModel.productIds.map((id) => {
    const product = productsById.get(id)
    if (!product) throw new Error(`Unknown product ${id} linked to ${currentModel.id}`)
    return product
  })
  if (linked.length !== 3) throw new Error(`${currentModel.id} must have exactly three products`)
  return linked as [Product, Product, Product]
}
