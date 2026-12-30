export type ProductPrice = {
  amount?: number
  currency?: string
}

export type ProductCategory = {
  _id: string
  name: string
}

export type Product = {
  _id: string
  name: string
  /** The company's own code. No two products have the same one */
  code?: string
  description?: string
  category?: string | ProductCategory
  subCategory?: string | ProductCategory
  price?: ProductPrice
  prices?: ProductPrice[]
  previous_prices?: number
  tags?: string[]
  /** 1 = VAT applies, 4 = non-taxable */
  taxType?: number
  image?: string
}

export type ProductPayload = {
  name: string
  /** The company's own code. No two products have the same one */
  code?: string
  description?: string
  category?: string
  subCategory?: string
  price?: ProductPrice
  prices?: ProductPrice[]
  previous_prices?: number
  tags?: string[]
  /** 1 = VAT applies, 4 = non-taxable */
  taxType?: number
  image?: string
}
