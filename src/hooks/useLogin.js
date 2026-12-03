import { useMutation, useQueryClient } from '@tanstack/react-query';
import { login } from '../api/auth.js';

export const useLogin = () => {
    const queryClient = useQueryClient(); // Obtiene el cliente de React Query
    return useMutation({
        mutationFn: login,
        onSuccess: () => queryClient.removeQueries({ queryKey: ['current-user'] }),
        onError: (error) => {
        console.error('Login fallido:', error);
        // Puedes mostrar una notificación al usuario aquí
        // Opcional: limpiar la caché o el token en caso de un error
        queryClient.removeQueries({ queryKey: ['current-user'] });
        },
    });
};