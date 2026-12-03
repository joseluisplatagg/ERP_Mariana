import { useQuery } from '@tanstack/react-query';
import { getActiveEmployeeCount, getStaffRegistration } from '../../../api/staff';
import useUser from '../../../hooks/useUser';

const StaffCard = ({ value, title, detail }) => (
  <div className='bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex gap-3.5 items-start'>
    <div className='p-2.5 bg-emerald-50 text-emerald-900 rounded-xl text-sm shrink-0'>
      {value ?? '…'}
    </div>
    <div className='flex flex-col gap-1 text-left'>
      <h4 className='text-xs font-bold text-gray-800'>{title}</h4>
      <p className='text-[11px] font-semibold text-gray-500 leading-relaxed'>{detail}</p>
    </div>
  </div>
);

const HomePage = () =>{
    const permissions = useUser().data?.permissions ?? [];
    // El desglose con y sin alta exige nómina; sin ese permiso solo se muestra el total de activos.
    const canSeeRegistration = permissions.includes('nomina.ver');
    const canSeeStaff = canSeeRegistration || permissions.includes('catalogos.ver');

    // La llave empieza con 'catalog': guardar en un catálogo refresca estas cifras.
    const registration = useQuery({
        queryKey: ['catalog', 'employees', 'registration-summary'],
        queryFn: getStaffRegistration,
        enabled: canSeeRegistration,
    });
    const active = useQuery({
        queryKey: ['catalog', 'employees', 'active-count'],
        queryFn: getActiveEmployeeCount,
        enabled: canSeeStaff && !canSeeRegistration,
    });
    const error = registration.error ?? active.error;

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

            {canSeeStaff && (
              <div className='flex flex-col gap-4 w-full lg:max-w-2xl'>
                <h3 className='text-xs font-bold text-gray-400 uppercase tracking-wider px-1 text-left'>
                  Plantilla Actual
                </h3>

                {error ? (
                  <p role='alert' className='text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl p-3 text-left'>
                    {error.message}
                  </p>
                ) : (
                  <div className='flex flex-col gap-3'>
                    {canSeeRegistration ? (
                      <>
                        <StaffCard value={registration.data?.registered} title='Con alta'
                          detail='Personal activo con una relación laboral vigente de tipo con alta.' />
                        <StaffCard value={registration.data?.unregistered} title='Sin alta'
                          detail='Personal activo con una relación laboral vigente de otro tipo.' />
                      </>
                    ) : (
                      <StaffCard value={active.data} title='Empleados activos'
                        detail='Registros activos en el catálogo de empleados.' />
                    )}
                  </div>
                )}
              </div>
            )}
        </div>
    );
}

export default HomePage;
