/**
 * Folder Loader & File System Utilities
 * Supports reading local directories via File System Access API,
 * HTML5 webkitdirectory input, and Drag-and-Drop recursive scanning.
 */

import type { DragEvent } from 'react';

export interface LoadedFileResult {
  path: string;
  content: string;
  isBinary?: boolean;
}

export interface FolderLoadOutcome {
  folderName: string;
  files: Record<string, string>;
  fileCount: number;
}

/**
 * Normalizes relative paths to ensure standard POSIX format (forward slashes)
 * and strips root wrapper if needed while retaining the internal directory structure.
 */
export function normalizeFolderPath(relativePath: string, rootFolderName?: string): string {
  let cleaned = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (rootFolderName && cleaned.startsWith(`${rootFolderName}/`)) {
    cleaned = cleaned.slice(rootFolderName.length + 1);
  }
  // If the files are directly at the root and don't start with 'content/', prefix with 'content/'
  // so that the compiler's default contentDir scanner picks them up seamlessly.
  if (!cleaned.startsWith('content/')) {
    cleaned = `content/${cleaned}`;
  }
  return cleaned;
}

/**
 * Checks if a file is an image or binary asset
 */
export function isBinaryAsset(filename: string): boolean {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));
  return ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.ico', '.pdf', '.woff', '.woff2'].includes(ext);
}

/**
 * Reads a browser File object as text or base64 data URL
 */
export async function readFileContent(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    if (isBinaryAsset(file.name) && !file.name.endsWith('.svg')) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file, 'utf-8');
    }
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
  });
}

/**
 * Reads all files from a standard <input type="file" webkitdirectory /> change event
 */
export async function loadFolderFromFileList(fileList: FileList): Promise<FolderLoadOutcome> {
  const files: Record<string, string> = {};
  const fileArray = Array.from(fileList);

  if (fileArray.length === 0) {
    throw new Error('No files selected in folder.');
  }

  // Determine root folder name from the first file's webkitRelativePath
  const firstPath = fileArray[0].webkitRelativePath || fileArray[0].name;
  const rootFolderName = firstPath.includes('/') ? firstPath.split('/')[0] : 'local-project';

  for (const file of fileArray) {
    // Skip system hidden files like .DS_Store, .git, etc.
    const pathParts = (file.webkitRelativePath || file.name).split('/');
    if (pathParts.some((p) => p.startsWith('.') && p !== '.github')) {
      continue;
    }

    try {
      const content = await readFileContent(file);
      const normalized = normalizeFolderPath(file.webkitRelativePath || file.name, rootFolderName);
      files[normalized] = content;
    } catch (err) {
      console.warn(`Could not read file ${file.name}:`, err);
    }
  }

  return {
    folderName: rootFolderName,
    files,
    fileCount: Object.keys(files).length,
  };
}

/**
 * Recursively scans a FileSystemDirectoryHandle (Modern Chrome / Edge File System Access API)
 */
async function scanDirectoryHandle(
  dirHandle: FileSystemDirectoryHandle,
  currentPath: string,
  outFiles: Record<string, string>
): Promise<void> {
  // @ts-expect-error - entries() exists on standard FileSystemDirectoryHandle in modern browsers
  for await (const [name, handle] of dirHandle.entries()) {
    if (name.startsWith('.') && name !== '.github') continue;
    if (name === 'node_modules' || name === 'dist' || name === '.git') continue;

    const relPath = currentPath ? `${currentPath}/${name}` : name;

    if (handle.kind === 'directory') {
      await scanDirectoryHandle(handle as FileSystemDirectoryHandle, relPath, outFiles);
    } else if (handle.kind === 'file') {
      const file = await (handle as FileSystemFileHandle).getFile();
      const content = await readFileContent(file);
      const normalized = normalizeFolderPath(relPath);
      outFiles[normalized] = content;
    }
  }
}

/**
 * Prompts the user to pick a local folder using the Native File System Access API
 */
export async function openNativeDirectoryPicker(): Promise<FolderLoadOutcome | null> {
  if (typeof window === 'undefined' || !('showDirectoryPicker' in window)) {
    return null;
  }

  try {
    // @ts-expect-error - showDirectoryPicker on Window
    const dirHandle: FileSystemDirectoryHandle = await window.showDirectoryPicker({
      mode: 'read',
    });

    const files: Record<string, string> = {};
    await scanDirectoryHandle(dirHandle, '', files);

    return {
      folderName: dirHandle.name,
      files,
      fileCount: Object.keys(files).length,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      // User cancelled picker
      return null;
    }
    throw err;
  }
}

/**
 * Reads dropped items from a DragEvent supporting both files and recursive directories
 */
export async function loadFolderFromDragEvent(event: DragEvent): Promise<FolderLoadOutcome | null> {
  const items = event.dataTransfer.items;
  if (!items || items.length === 0) return null;

  const files: Record<string, string> = {};
  let detectedRoot = 'dropped-folder';

  async function traverseEntry(entry: FileSystemEntry, currentPath: string): Promise<void> {
    if (entry.name.startsWith('.') && entry.name !== '.github') return;
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') return;

    if (entry.isFile) {
      const fileEntry = entry as FileSystemFileEntry;
      const file: File = await new Promise((resolve, reject) => {
        fileEntry.file(resolve, reject);
      });
      const content = await readFileContent(file);
      const filePath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
      const normalized = normalizeFolderPath(filePath, detectedRoot);
      files[normalized] = content;
    } else if (entry.isDirectory) {
      const dirEntry = entry as FileSystemDirectoryEntry;
      const reader = dirEntry.createReader();
      const entries: FileSystemEntry[] = await new Promise((resolve, reject) => {
        reader.readEntries(resolve, reject);
      });
      for (const child of entries) {
        const nextPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
        await traverseEntry(child, nextPath);
      }
    }
  }

  const entriesToProcess: FileSystemEntry[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind === 'file') {
      const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
      if (entry) {
        if (entry.isDirectory && i === 0) {
          detectedRoot = entry.name;
        }
        entriesToProcess.push(entry);
      }
    }
  }

  if (entriesToProcess.length === 0 && event.dataTransfer.files.length > 0) {
    return loadFolderFromFileList(event.dataTransfer.files);
  }

  for (const entry of entriesToProcess) {
    await traverseEntry(entry, '');
  }

  return {
    folderName: detectedRoot,
    files,
    fileCount: Object.keys(files).length,
  };
}
