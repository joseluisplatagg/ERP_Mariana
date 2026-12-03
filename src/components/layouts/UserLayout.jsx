import { Outlet } from '@tanstack/react-router'
import {Sidebar} from './Sidebar';
import Footer from './Footer';
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBars, faXmark } from '@fortawesome/free-solid-svg-icons';

const UserLayout = () => {
  // Abierto de inicio en pantallas grandes; en teléfono no debe tapar el contenido.
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 768)

  return ( 
    <div className="min-h-screen flex flex-col justify-between w-full">

      {/* Botón flotante para abrir/cerrar el Sidebar */}
      <button 
        type="button"
        aria-label={isSidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-emerald-900 text-white hover:bg-emerald-800 transition-colors shadow-md"
      >
        <FontAwesomeIcon icon={isSidebarOpen ? faXmark : faBars} className="w-5 h-5" />
      </button>
      
      <div className='flex min-h-screen w-full bg-gray-50 overflow-x-hidden relative'>
        
        {/* 1. SIDEBAR COLAPSABLE */}
        <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

        {/* CONTENEDOR PRINCIPAL: Se desplaza a la derecha en pantallas grandes si el sidebar está abierto */}
        <div className={`flex-1 flex flex-col justify-between min-h-screen min-w-0 transition-all duration-300
            ${isSidebarOpen ? 'md:pl-64' : 'md:pl-0'}`}
        >
          <div className='w-full flex flex-col flex-1'>
            {/* Margen superior extra en el main para que el botón flotante no tape tu contenido */}
            <main className='w-full p-6 md:p-10 pt-16 md:pt-16 max-w-7xl mx-auto flex-1'>
              <Outlet />
            </main>
          </div>
          <Footer />
        </div>
      </div>
    </div>
  );

};
export default UserLayout;