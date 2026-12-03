import { createFileRoute } from '@tanstack/react-router'
import Inventory from '../../components/pages/Inventory/Inventory'

export const Route = createFileRoute('/__authenticated/inventory')({
  component: Inventory,
})
