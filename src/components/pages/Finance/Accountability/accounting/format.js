import { money } from '../../../Inventory/shared/format'

/** Importe en centavos. */
export const amount = (value) => money(value / 100)
