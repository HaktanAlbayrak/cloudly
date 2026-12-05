/**
 * Example usage of the generic API layer in `../base.ts`.
 * Uses JSONPlaceholder (a public fake REST API) as the backing resource.
 */
import { CrudApi, type ICrudApi } from "../base";

export interface Post {
  id: number;
  userId: number;
  title: string;
  body: string;
}

export type NewPost = Omit<Post, "id">;

// UserRepository : BaseRepository<User>, IUserRepository equivalent.
// getAll/getById/create/update/delete are inherited; add resource-specific calls here.
class PostApi extends CrudApi<Post, number> {
  constructor() {
    super("https://jsonplaceholder.typicode.com", "posts");
  }

  getByUser(userId: number): Promise<Post[]> {
    return this.getAll({ userId });
  }
}

export const postApi = new PostApi();

/**
 * TypeScript is structurally typed: any object with the right shape satisfies
 * the interface, no `implements` or mocking library needed. Handy for tests,
 * Storybook, or working offline.
 */
export function createInMemoryPostApi(
  seed: Post[] = [],
): ICrudApi<Post, number> {
  let posts = [...seed];
  let nextId = Math.max(0, ...posts.map((p) => p.id)) + 1;

  const find = (id: number) => {
    const post = posts.find((p) => p.id === id);
    if (!post) throw new Error(`Post ${id} not found`);
    return post;
  };

  return {
    getAll: async () => [...posts],
    getById: async (id) => find(id),
    create: async (dto) => {
      const post = { ...dto, id: nextId++ };
      posts.push(post);
      return post;
    },
    update: async (id, dto) => {
      const updated = { ...find(id), ...dto, id };
      posts = posts.map((p) => (p.id === id ? updated : p));
      return updated;
    },
    delete: async (id) => {
      posts = posts.filter((p) => p.id !== id);
    },
  };
}
