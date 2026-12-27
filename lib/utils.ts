export { cn } from "cn"

// Keeps hyphenated words such as "Chapter-wise" on one line.
export function unbroken(text: string) {
  return text.replace(/(?<=\S)-(?=\S)/g, "\u2011")
}
