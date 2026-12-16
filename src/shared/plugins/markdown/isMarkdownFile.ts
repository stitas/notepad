import manifest from './manifest.json';

/** Whether the file name has one of the Markdown plugin's extensions. */
export function isMarkdownFile(fileName: string): boolean {
  const name = fileName.toLowerCase();
  return manifest.fileExtensions.some((extension) => name.endsWith(extension));
}
