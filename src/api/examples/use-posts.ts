/**
 * Example React Query hooks built on the generic API layer.
 * Hooks depend on the interfaces (IReadApi / ICrudApi), not the concrete class,
 * so a different implementation can be passed in (e.g. createInMemoryPostApi()).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ICrudApi, IReadApi } from "../base";
import { postApi, type NewPost, type Post } from "./post-api";

export const postKeys = {
  all: ["posts"] as const,
  detail: (id: number) => [...postKeys.all, id] as const,
};

export function usePosts(api: IReadApi<Post, number> = postApi) {
  return useQuery({
    queryKey: postKeys.all,
    queryFn: () => api.getAll(),
  });
}

export function usePost(id: number | undefined, api: IReadApi<Post, number> = postApi) {
  return useQuery({
    queryKey: postKeys.detail(id ?? 0),
    queryFn: () => api.getById(id!),
    enabled: id !== undefined,
  });
}

export function useCreatePost(api: ICrudApi<Post, number> = postApi) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: NewPost) => api.create(dto),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}

export function useDeletePost(api: ICrudApi<Post, number> = postApi) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => api.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}
