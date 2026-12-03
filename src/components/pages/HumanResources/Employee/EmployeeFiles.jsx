import { faUserPlus } from '@fortawesome/free-solid-svg-icons'
import { findCatalog } from '../../../../catalogs/definitions'
import CatalogPage from '../../Catalogs/CatalogPage'

// Mismo catálogo y mismas acciones que /catalogs/employees, contra la API.
const EMPLOYEES = findCatalog('employees')

const EmployeeFiles = () => (
  <div className="min-h-screen bg-gray-50 p-6 font-sans antialiased text-gray-800">
    <div className="max-w-7xl mx-auto flex flex-col gap-4">
      <header className="rounded-2xl bg-linear-to-r from-emerald-950 via-emerald-800 to-cyan-700 px-8 py-6 text-white">
        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">Panel de Control</span>
        <h1 className="text-3xl font-bold tracking-tight mt-0.5">Plantilla de Colaboradores</h1>
      </header>

      <CatalogPage definition={EMPLOYEES} createLabel="Registrar Empleado" createIcon={faUserPlus} />
    </div>
  </div>
)

export default EmployeeFiles
