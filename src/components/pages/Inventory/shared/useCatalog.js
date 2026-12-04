import { useQuery } from '@tanstack/react-query'
import { fetchAll } from '../../../../api/catalogs'
import { optionLabel } from '../../Catalogs/labels'

/**
 * Registros de un catálogo (incluidos inactivos, para nombrar el historial). Comparte caché con Catálogos.
 * Cada catálogo pide su propio permiso: productos y proveedores `productos.ver`; almacenes `inventario.ver`;
 * motivos, unidades y empleados `catalogos.ver`.
 */
export default function useCatalog(path, { enabled = true } = {}) {
  const query = useQuery({ queryKey: ['catalog-options', path], queryFn: () => fetchAll(path), enabled })
  const items = query.data ?? []
  const find = (id) => items.find((item) => item.id === id)
  return {
    items,
    active: items.filter((item) => item.isActive !== false),
    find,
    name: (id) => {
      if (id === null || id === undefined) return '—'
      const found = find(id)
      return found ? optionLabel(found) : `#${id}`
    },
    error: query.error,
    isPending: query.isPending,
  }
}

/** Productos con la abreviatura de sus unidades. */
export function useProducts() {
  const products = useCatalog('products')
  const units = useCatalog('units-of-measure')
  const unit = (id) => units.find(id)?.abbreviation ?? ''
  return {
    ...products,
    inventoried: products.active.filter((product) => product.isInventoried),
    consumptionUnit: (id) => unit(products.find(id)?.consumptionUnitId),
    purchaseUnit: (id) => unit(products.find(id)?.purchaseUnitId),
  }
}
