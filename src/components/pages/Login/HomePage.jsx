import useUser from '../../../hooks/useUser';

const HomePage = () =>{
    const canSeePayroll = Boolean(useUser().data?.permissions.includes('nomina.ver'));

    return(
        <div className='w-full flex flex-col gap-8'>
            {/* 🌟 ENCABEZADO DE BIENVENIDA */}
            <div className='flex flex-col gap-1'>
              <h1 className='text-2xl font-black text-gray-900 tracking-tight'>
                ¡Bienvenida de vuelta! 👋
              </h1>
              <p className='text-xs font-semibold text-gray-400 uppercase tracking-wider'>
                Service Sucursal Car Wash - Panel de Control
              </p>
            </div>

            {/* 📰 SECCIÓN DE NOTICIAS E IMÁGENES (BICOLUMNA) */}
            <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 w-full'>
              
              {/* COLUMNA IZQUIERDA: NOTICIAS Y AVISOS (Ocupa 7 de 12 columnas) */}
              <div className='lg:col-span-7 flex flex-col gap-4'>
                <h3 className='text-xs font-bold text-gray-400 uppercase tracking-wider px-1'>
                  Plantilla Actual
                </h3>
                
                <div className='flex flex-col gap-3'>
                  {/* Nota 1 */}
                  <div className='bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex gap-3.5 items-start'>
                    <div className='p-2.5 bg-emerald-50 text-emerald-900 rounded-xl text-sm shrink-0'>
                      12
                    </div>
                    <div className='flex flex-col gap-1 text-left'>
                      <h4 className='text-xs font-bold text-gray-800'>Regulares </h4>
                      <p className='text-[11px] font-semibold text-gray-500 leading-relaxed'>
                        Colaborador que cuenta con todos los derechos y obligaciones por la empresa.
                      </p>
                    </div>
                  </div>

                  {/* Nota 2 */}
                  <div className='bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex gap-3.5 items-start'>
                    <div className='p-2.5 bg-emerald-50 text-emerald-900 rounded-xl text-sm shrink-0'>
                      10
                    </div>
                    <div className='flex flex-col gap-1 text-left'>
                      <h4 className='text-xs font-bold text-gray-800'>Irregulares</h4>
                      <p className='text-[11px] font-semibold text-gray-500 leading-relaxed'>
                        Colaborador que no cuenta con todos los derechos y obligaciones por la empresa.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* COLUMNA DERECHA: nómina, solo con permiso */}
              {canSeePayroll && (
                <div className='lg:col-span-5 flex flex-col gap-4'>
                  <h3 className='text-xs font-bold text-gray-400 uppercase tracking-wider px-1'>
                    Nómina
                  </h3>
                
                  <div className='w-full h-full min-h-[180px] bg-linear-to-br from-emerald-900 to-purple-950 rounded-2xl border border-emerald-950 p-6 flex flex-col justify-end text-left relative overflow-hidden shadow-sm group'>
                    {/* Efecto decorativo de fondo */}
                    <div className='absolute -right-10 -top-10 w-40 h-40 bg-white/5 rounded-full blur-2xl group-hover:bg-white/10 transition-all duration-300' />
                    <span className='mx-auto md:ml-20 text-xl font-bold bg-emerald-800 text-white backdrop-blur-md px-2.5 py-1 rounded-full self-center md:self-start mb-2 uppercase tracking-wide'> 
                      $ 100,000.00 
                    </span>
                    <span className='text-2xs font-bold bg-white/20 text-white backdrop-blur-md px-2.5 py-1 rounded-full self-start mb-2 uppercase tracking-wide'>
                      Valor actual nómina - NOV 2026
                    </span>
                    <h4 className='text-sm font-bold text-white mb-1'>Monto actual que se paga por la plantilla de los colaboradores.</h4>
                    <p className='text-[11px] font-medium text-emerald-100/80 leading-snug'>
                      Recuerda realizar la nómina, el pago de impuestos y las bajas
                    </p>
                  </div>
                </div>
              )}

            </div>
        </div>
    );
}

export default HomePage;
