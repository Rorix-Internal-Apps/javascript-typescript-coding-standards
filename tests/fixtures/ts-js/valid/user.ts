export interface User {
  id: number;
  name: string;
  tags: string[];
}

export function describeUser(user: User): string {
  const [firstTag] = user.tags;
  if (firstTag === undefined) {
    return user.name;
  }
  return `${user.name} (${firstTag})`;
}

export async function loadUsers(fetchUsers: () => Promise<User[]>): Promise<string[]> {
  const users = await fetchUsers();
  return users.map(user => describeUser(user));
}
