export type PlatformCompany = {
  id: string
  name: string
  code: string
  isActive: boolean
  isMain: boolean
  createdAt?: string
}

export type CreateCompanyPayload = {
  name: string
  code: string
  adminName: string
  adminEmail: string
  adminPassword: string
}

export type UpdateCompanyPayload = {
  name?: string
  code?: string
  isActive?: boolean
}
