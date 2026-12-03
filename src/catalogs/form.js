// Conversión entre registros de la API y valores del formulario.
export function toFormValues(fields, record) {
  return Object.fromEntries(
    fields.map((field) => {
      const value = record ? (field.read ? field.read(record) : record[field.name]) : field.default;
      if (field.type === 'bool') return [field.name, Boolean(value)];
      if (field.type === 'multiref' || field.type === 'multiselect') return [field.name, value ?? []];
      if (field.type === 'rows') return [field.name, (value ?? []).map((row) => toFormValues(field.columns, row))];
      // Un select obligatorio sin valor inicial toma la primera opción.
      if (field.type === 'select' && field.required) return [field.name, value ?? field.options[0]];
      return [field.name, value ?? ''];
    })
  );
}

export function toInput(fields, values, isUpdate) {
  const entries = fields
    // Los campos solo de alta (código, costo inicial) no se reenvían al editar.
    .filter((field) => !(isUpdate && field.createOnly))
    .map((field) => {
      const value = values[field.name];
      if (field.type === 'rows') return [field.name, value.map((row) => toInput(field.columns, row, isUpdate))];
      if (field.type === 'bool' || Array.isArray(value)) return [field.name, value];
      if (value === '') return [field.name, null];
      if (field.type === 'number' || field.type === 'ref') return [field.name, Number(value)];
      return [field.name, value];
    });
  // Omitir (en vez de enviar null) deja que la API aplique sus valores por defecto.
  return Object.fromEntries(entries.filter(([, value]) => value !== null));
}
