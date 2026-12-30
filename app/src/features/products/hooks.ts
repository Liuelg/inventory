import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { productApi } from "./api"
import type { ProductPayload } from "./types"

export function useProducts(enabled = true) {
  return useQuery({
    queryKey: ["products"],
    queryFn: () => productApi.list(),
    enabled,
  })
}

export function useCreateProduct() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: (payload: ProductPayload) => productApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
  })
}

export function useUpdateProduct() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: Partial<ProductPayload>
    }) => productApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()

  return useMutation({
    meta: { refused: "The product was not deleted" },
    mutationFn: (id: string) => productApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
  })
}

export function useMergeDuplicateProducts() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: () => productApi.mergeDuplicates(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] })
      qc.invalidateQueries({ queryKey: ["stock"] })
      qc.invalidateQueries({ queryKey: ["stores"] })
      qc.invalidateQueries({ queryKey: ["sales"] })
      qc.invalidateQueries({ queryKey: ["goodIns"] })
      qc.invalidateQueries({ queryKey: ["stockouts"] })
      qc.invalidateQueries({ queryKey: ["transfers"] })
    },
  })
}
