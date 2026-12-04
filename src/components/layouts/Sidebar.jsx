import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHouse, faMoneyBill1Wave, faStopwatch, faCarCrash
  ,faAddressBook, faUsers, faDiceD6, faRightFromBracket
  ,faPersonCirclePlus, faFileInvoice, faSquareMinus, faSquarePlus, faMoneyCheckDollar
  ,faSackDollar, faFilterCircleDollar, faClock, faChartLine, faReceipt,
  faCirclePlus, faBoxesStacked ,faCashRegister, faList, faKey, faClipboardList, faBuilding, faFileInvoiceDollar
  , faCarSide, faClipboardCheck, faTableColumns
} from '@fortawesome/free-solid-svg-icons';
import { canOpen } from '../../access/permissions'
import { logout } from '../../api/auth'
import useUser from '../../hooks/useUser'
import logoImg from '../../../public/pasion.gif'

export function Sidebar({ isOpen, setIsOpen }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const permissions = useUser().data?.permissions
  // En teléfono el menú tapa la pantalla: se cierra al elegir una opción.
  const closeOnMobile = () => { if (window.innerWidth < 768) setIsOpen(false) }
  
  // Estado para controlar qué dropdown está abierto de manera independiente
  const [openDropdowns, setOpenDropdowns] = useState({})

  // 1. Definición de rutas por sección 
  const menuPersonal = [
    { to: '/homePage', label: ' Inicio', icon: faHouse },
    { 
      label: ' Recursos Humanos', 
      isDropdown: true,
      submenu: [
        { to: '/employeeFiles', label: ' Expediente de Empleados', icon: faAddressBook},
        { to: '/employeeAttendence', label: ' Tiempos y Asistencia', icon: faStopwatch },
        { to: '/payrollCalculate', label: ' Cálculo de Nómina', icon: faMoneyBill1Wave },
        { to: '/benefits', label: ' Beneficios y Prestaciones', icon: faPersonCirclePlus },
      ]
    },
    { 
      label: ' Finanzas', 
      isDropdown: true,
      submenu: [
        { to: '/accountingModule', label: ' Contabilidad General', icon: faFileInvoice},
        { to: '/invoices', label: ' Facturación', icon: faFileInvoiceDollar},
        { to: '/accountPerPay', label: ' Cuentas por Pagar', icon: faCashRegister },
        { to: '/cashFlow', label: ' Flujo de efectivo', icon: faSackDollar },
        { to: '/controlCosts', label: ' Control y costos', icon: faFilterCircleDollar }
      ]
    },
    { 
      label: ' Ventas', 
      isDropdown: true,
      submenu: [
        { to: '/sales', label: ' Crear Venta', icon: faCirclePlus},
        { to: '/salesHistory', label: ' Historial de Ventas', icon: faFileInvoice},
      ]
    },
    { 
      label: ' Órdenes de servicio', 
      isDropdown: true,
      submenu: [
        { to: '/orders', label: ' Alta de órdenes', icon: faCarSide },
        { to: '/orders/inspection', label: ' Recepción y entrega', icon: faClipboardCheck },
        { to: '/orders/board', label: ' Tablero de piso', icon: faTableColumns },
      ]
    },
    { 
      label: ' Compras', 
      isDropdown: true,
      submenu: [
        { to: '/purchases', label: ' Registrar Compra', icon: faCirclePlus},
        { to: '/purchasesHistory', label: ' Historial de Compras', icon: faFileInvoice},
      ]
    },
    { 
      label: ' Inventario', 
      isDropdown: true,
      submenu: [
        { to: '/inventory', label: ' Inventario de Insumos', icon: faBoxesStacked },
      ]
    },
    { 
      label: ' Finanzas y Métricas', 
      isDropdown: true,
      submenu: [
        { to: '/generalDashboard', label: ' Tablero General', icon: faChartLine },
        { to: '/salesIncomes', label: ' Ventas e Ingresos', icon: faReceipt },
      ]
    },
    {
      label: ' Configuración',
      isDropdown: true,
      submenu: [
        { to: '/catalogs', label: ' Catálogos', icon: faList },
        { to: '/company', label: ' Datos de la Empresa', icon: faBuilding },
        { to: '/usersSettings', label: ' Usuarios', icon: faUsers },
        { to: '/permissionsSettings', label: ' Roles y Permisos', icon: faDiceD6 },
        { to: '/auditSettings', label: ' Auditoría', icon: faClipboardList },
        { to: '/priceServicesSettings', label: ' Servicios y Precios', icon: faCarCrash },
        { to: '/providersSettings', label: ' Proveedores', icon: faAddressBook },
        { to: '/payrollSettings', label: ' Configuración de Nómina', icon: faMoneyCheckDollar },
        { to: '/timeAttendenceSettings', label: ' Control de Tiempos y Faltas', icon: faClock }
      ]
    },
  ]

  const handleLogout = async () => {
    await logout()
    localStorage.clear()
    await navigate({ to: '/login' })
    queryClient.removeQueries()
  }
  // Alternar el estado abierto/cerrado de un menú desplegable específico
  const toggleDropdown = (label) => {
    setOpenDropdowns((prev) => ({
      ...prev,
      [label]: !prev[label],
    }))
  }

  // Solo lo que el usuario puede abrir; una sección sin opciones no se muestra.
  const allowed = (link) => canOpen(link.to, permissions)
  const activeMenu = menuPersonal
    .map((link) => (link.isDropdown ? { ...link, submenu: link.submenu.filter(allowed) } : link))
    .filter((link) => (link.isDropdown ? link.submenu.length > 0 : allowed(link)))

  // Función Limpiadora de texto (Remueve emojis, viñetas y espacios sobrantes)
  const cleanLabel = (label) => label.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ() ]/g, '').trim()

  // 2. Renderizador de enlaces con los estilos integrados de tu tarjeta flotante fucsia
  const renderLinks = (links) => links.map((link, index) => {
    // CASO A: Si el ítem es un submenú desplegable (Dropdown)
    if (link.isDropdown) {
      const isDropdownOpen = !!openDropdowns[link.label]
      
      return (
        <div key={index} className='flex flex-col w-full gap-1'>
          {/* Botón Padre en la Tarjeta Flotante */}
          <button
            type='button'
            onClick={() => toggleDropdown(link.label)}
            className='flex items-center justify-between w-full px-3  rounded-xl text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white transition-all duration-200 cursor-pointer text-left'
          >
            <div className="flex items-center gap-3">
              
              <span>
                
                {cleanLabel(link.label)}</span>
            </div>
            {/* Flecha indicadora con rotación animada */}
            <span className={`text- text-emerald-300 transition-transform duration-200 ${isDropdownOpen ? '' : ''}`}>
              <FontAwesomeIcon className='pr-2  text-cyan-400'  icon={isDropdownOpen ? faSquareMinus : faSquarePlus} />
            </span>
          </button>

          {/* Submenú desplegable con transiciones */}
          {isDropdownOpen && (
            <div className='flex flex-col pl-4 border-l border-emerald-500/30 ml-5 transition-all duration-300'>
              {link.submenu.map((subItem, subIndex) => (
                <Link
                  key={subIndex}
                  to={subItem.to}
                  onClick={closeOnMobile}
                  className='flex items-center gap-3 px-3 rounded-lg text-xs font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer'
                  activeProps={{
                    className: 'bg-white/15 text-white font-bold border-l-4 border-emerald-400 pl-2'
                  }}
                >
                  <FontAwesomeIcon className='pr-2  text-cyan-400'  icon={(subItem.icon)} />
                  <span>{cleanLabel(subItem.label)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )
    }

    // CASO B: Enlaces estándar normales
    return (
      <Link
        key={index}
        to={link.to}
        search={link.search} // Soporta parámetros query como { step: 1 } de TanStack
        onClick={closeOnMobile}
        className='flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white transition-all duration-200 cursor-pointer'
        activeProps={{
          className: 'bg-white/20 text-white font-bold border-l-4 border-emerald-400 pl-2 shadow-inner'
        }}
      >
        <FontAwesomeIcon className='pr-2 text-xl text-cyan-400'  icon={(link.icon)} />
        <span>{cleanLabel(link.label)}</span>
      </Link>
    )
  })

  return (
    <>
      {/* FONDO OSCURO EN MÓVILES */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/40 z-30 md:hidden transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* CONTENEDOR DEL SIDEBAR */}
      <aside
        className={`fixed top-0 left-0 h-screen w-64 z-40 flex flex-col justify-between p-4 bg-radial-[at_25%_25%] from-white to-orange-700/10 to-75% border-r border-gray-200 shadow-xl select-none transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div>
          {/* 1. PARTE SUPERIOR: CABECERA */}
          <div className="flex items-center gap-3 pt-14 md:pt-2 pb-4 px-2 border-b border-gray-100">
            <div className="w-9 h-9 rounded-xl bg-emerald-900 text-white flex items-center justify-center font-black shadow-sm overflow-hidden">
              <img  
                src={logoImg}  
                alt="Logotipo" 
                className="h-9 w-auto object-contain transition-transform duration-200" 
              />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-gray-800 tracking-wide text-sm ">
                ERP
              </span>
              <span className="text-3xs font-bold text-emerald-900 uppercase tracking-tighter  mt-0.5">
                MARIANA COMPANY
              </span>
            </div>
          </div>

          {/* 2. PARTE CENTRAL: EL MENÚ (Usa la función unificada) */}
          <div className="my-4 p-4 rounded-2xl bg-linear-to-b from-emerald-950 via-emerald-900 to-cyan-950 text-white shadow-inner flex flex-col gap-2 max-h-[calc(100vh-180px)] overflow-y-auto">
            <span className="text-3xs font-bold text-emerald-300/80 uppercase tracking-widest px-2 mb-2">
              Navegación 
            </span>
            
            <nav className="flex flex-col">
              {renderLinks(activeMenu)}
            </nav>
          </div>
        </div>

        {/* 3. PARTE INFERIOR: USUARIO Y BOTÓN DE LOGOUT */}
        <div className="pt-4 border-t border-gray-100 flex flex-col gap-3">
          <Link to='/changePassword' onClick={closeOnMobile} className='btn px-5 text-xs font-bold text-emerald-900 hover:underline'>
            <FontAwesomeIcon className='mr-1.5' icon={faKey} />Cambiar contraseña
          </Link>
          {/* Tarjeta de Información del Usuario */}
          <div className="flex items-center gap-3 px-2 py-1.5 rounded-xl bg-gray-50/80">
            {/* Botón de Cerrar Sesión de forma elegante */}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-xs font-bold text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer group"
                  >
                <FontAwesomeIcon className='pr-2 text-2xl text-red-700'  icon={faRightFromBracket} />    
                <span>Cerrar Sesión</span>
            </button>
          </div>

           
          </div>
      </aside>
    </>
  )
}

