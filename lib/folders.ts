// Folders a teacher groups the tests of a series into, up to three levels deep.

export type Folder = { id: number; title: string; parentId: number | null }

export type FolderNode<T> = {
  id: number
  title: string
  folders: FolderNode<T>[]
  items: T[]
  // Items in this folder and the ones inside it.
  count: number
}

// Empty folders are left out. Items without a folder come back on their own.
export function folderTree<T>(
  folders: Folder[],
  items: T[],
  folderOf: (item: T) => number | null | undefined
): { folders: FolderNode<T>[]; items: T[] } {
  const known = new Set(folders.map((f) => f.id))
  const place = (id: number | null | undefined) =>
    id != null && known.has(id) ? id : null
  const inside = (parent: number | null): FolderNode<T>[] =>
    folders
      .filter((f) => place(f.parentId) === parent)
      .map((f) => {
        const children = inside(f.id)
        const own = items.filter((i) => place(folderOf(i)) === f.id)
        return {
          id: f.id,
          title: f.title,
          folders: children,
          items: own,
          count: children.reduce((n, c) => n + c.count, own.length),
        }
      })
      .filter((f) => f.count > 0)
  return {
    folders: inside(null),
    items: items.filter((i) => place(folderOf(i)) === null),
  }
}
