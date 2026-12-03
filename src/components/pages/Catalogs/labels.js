export const optionLabel = (item) => {
  const name = [item.name ?? item.fullName, item.lastName].filter(Boolean).join(' ')
  return item.code ? `${item.code} · ${name}` : name || `#${item.id}`
}
