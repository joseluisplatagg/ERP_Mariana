import { useQuery } from "@tanstack/react-query";
import { getUserState } from "../api/auth";

export default function useUser(){
    return useQuery({
        queryKey:['current-user'],
        queryFn:getUserState,
        staleTime: 1000 * 60 * 5
    });
}