// Un VIN tiene 17 caracteres y no usa I, O ni Q.
const VIN = /^[A-HJ-NPR-Z0-9]{17}$/

/** Una unidad por renglón: `VIN, placas, número económico` (los dos últimos opcionales). */
export function parseUnits(text) {
  const seen = new Set()
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [vin, plates = '', fleetNumber = ''] = line.split(/[,;\t]/).map((part) => part.trim().toUpperCase())
      let problem = ''
      if (!VIN.test(vin)) problem = 'VIN no válido: 17 caracteres, sin I, O ni Q'
      else if (seen.has(vin)) problem = 'VIN repetido en el lote'
      else if (plates.length > 12) problem = 'Placas de más de 12 caracteres'
      else if (fleetNumber.length > 30) problem = 'Número económico de más de 30 caracteres'
      seen.add(vin)
      return { vin, plates, fleetNumber, problem }
    })
}
