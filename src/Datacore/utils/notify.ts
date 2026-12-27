/** Shows an Obsidian notice in the corner of the window. */
export const notify = (message: string) => {
  // Obsidian exposes Notice as a global, but its types only export it.
  const { Notice } = window as unknown as {
    Notice: new (message: string) => unknown
  }
  new Notice(message)
}
