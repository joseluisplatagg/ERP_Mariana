import { cost, day, quantity } from './shared/format'

/** Partidas de un movimiento. La respuesta solo trae ids de producto: el nombre sale del catálogo. */
export default function MovementLines({ lines, products }) {
  return (
    <ul className="flex flex-col gap-1">
      {lines.map((line) => (
        <li key={line.id} className="flex flex-wrap gap-x-3">
          <span className="font-bold text-gray-900">{products.name(line.productId)}</span>
          <span>{quantity(line.quantity, products.consumptionUnit(line.productId))}</span>
          <span className="text-gray-500">a {cost(line.unitCost)}</span>
          {line.lotNumber && <span className="text-gray-500">Lote {line.lotNumber}{line.expiryDate ? `, caduca ${day(line.expiryDate)}` : ''}</span>}
        </li>
      ))}
    </ul>
  )
}
