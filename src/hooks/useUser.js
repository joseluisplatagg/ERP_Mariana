import { useQuery } from '@tanstack/react-query';
import { userStateQuery } from '../api/auth';

export default function useUser() {
  return useQuery(userStateQuery);
}
