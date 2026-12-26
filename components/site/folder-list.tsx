import { ChevronRight, Folder } from "lucide-react"
import { Fragment } from "react"
import type { FolderNode } from "@/lib/folders"

// A bordered list whose folders open in place. `items` draws the tests of one level.
export function FolderList<T>({
  tree,
  items,
  note,
}: {
  tree: { folders: FolderNode<T>[]; items: T[] }
  items: (items: T[]) => React.ReactNode
  // Shown beside a folder's name, such as how many tests it holds.
  note: (folder: FolderNode<T>) => string
}) {
  return (
    <div className="divide-y overflow-hidden rounded-lg border">
      <Level tree={tree} items={items} note={note} />
    </div>
  )
}

function Level<T>({
  tree,
  items,
  note,
}: React.ComponentProps<typeof FolderList<T>>) {
  return (
    <>
      {tree.folders.map((f) => (
        <details key={f.id} className="group/folder">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
            <Folder className="size-5 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1 text-[1.0625rem] leading-snug font-semibold">
              {f.title}
            </span>
            <span className="shrink-0 text-sm text-muted-foreground">
              {note(f)}
            </span>
            <ChevronRight
              className="size-4 shrink-0 [[open]>summary>&]:rotate-90"
              aria-hidden
            />
          </summary>
          <div className="divide-y border-t ps-4 sm:ps-6">
            <Level tree={f} items={items} note={note} />
          </div>
        </details>
      ))}
      {tree.items.length > 0 && <Fragment>{items(tree.items)}</Fragment>}
    </>
  )
}

// Every item inside a folder, at any depth.
export function itemsIn<T>(folder: FolderNode<T>): T[] {
  return [...folder.folders.flatMap(itemsIn), ...folder.items]
}
