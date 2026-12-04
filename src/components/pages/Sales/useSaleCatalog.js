import { useQueries, useQuery } from '@tanstack/react-query'
import { apiClient } from '../../../api/apiClient'
import { fetchAll } from '../../../api/catalogs'

// La venta al público se atiende en instalaciones propias.
const SALE_MODALITY = 'INSTALACION'

const useList = (path) => useQuery({ queryKey: ['catalog-options', path], queryFn: () => fetchAll(path) })

/**
 * Servicios que se pueden vender para un tamaño de vehículo, con su precio vigente.
 * Sin opciones es la venta al público; las órdenes indican modalidad y cliente (aplica su convenio).
 */
export function useSaleCatalog(vehicleTypeId, { modalityCode = SALE_MODALITY, clientId } = {}) {
  const types = useList('vehicle-types')
  const modalities = useList('service-modalities')
  const services = useList('services')
  const categories = useList('service-categories')
  const taxes = useList('taxes')
  const priceLists = useList('price-lists')

  const vehicleTypes = (types.data ?? [])
    .filter((type) => type.isActive && type.status === 'ACTIVO')
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const modalityId = modalities.data?.find((modality) => modality.code === modalityCode)?.id
  const allows = modalityCode === 'EN_SITIO' ? 'allowsOnSite' : 'allowsInstallation'
  const sellable = (services.data ?? []).filter((service) => service.isActive && service[allows])

  // Sin clientId la API resuelve contra la lista general vigente.
  const quotes = useQueries({
    queries: sellable.map((service) => {
      const query = { serviceId: service.id, vehicleTypeId, modalityId, clientId }
      return {
        queryKey: ['price-quote', query],
        queryFn: () => apiClient.get('/price-lists/resolve', { query }),
        enabled: Boolean(vehicleTypeId && modalityId),
        retry: false,
      }
    }),
  })

  const catalog = sellable.map((service, index) => {
    const quote = quotes[index]
    const list = priceLists.data?.find((item) => item.id === quote.data?.priceListId)
    const tax = taxes.data?.find((item) => item.id === service.taxId)
    const ready = Boolean(quote.data && list && tax)
    return {
      id: service.id,
      sku: service.code,
      name: service.name,
      category: categories.data?.find((item) => item.id === service.categoryId)?.name ?? '',
      price: ready ? quote.data.price : null,
      taxRate: tax ? tax.rate / 100 : null,
      includesTax: list?.includesTax ?? false,
      priceNote: !vehicleTypeId ? 'Elige el tamaño' : quote.error ? quote.error.message : ready ? '' : 'Consultando…',
    }
  })

  const base = [types, modalities, services, categories, taxes, priceLists]
  return {
    vehicleTypes,
    modalityCode,
    catalog,
    isLoading: base.some((query) => query.isPending),
    error: base.find((query) => query.error)?.error,
  }
}
