/** Plain (non-client) helpers shared by admin server pages and client views. */

/** Serializable project shape the console views and the quick-edit sheet share. */
export type AdminProjectRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  technologies: string[];
  published: boolean;
  featured: boolean;
  sortOrder: number;
  githubLink: string | null;
};

export function toProjectRow(p: AdminProjectRow): AdminProjectRow {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    description: p.description,
    category: p.category,
    technologies: p.technologies,
    published: p.published,
    featured: p.featured,
    sortOrder: p.sortOrder,
    githubLink: p.githubLink,
  };
}

/** PATCH helper that surfaces the API's error text. */
export async function apiJson<T = unknown>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data as T;
}
