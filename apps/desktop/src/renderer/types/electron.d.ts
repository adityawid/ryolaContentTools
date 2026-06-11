export {};

declare global {
  interface Window {
    electronAPI?: {
      openFileDialog: (options: any) => Promise<{ canceled: boolean; filePaths: string[] }>;
      saveFileDialog: (options: any) => Promise<{ canceled: boolean; filePath?: string }>;
      readFile: (path: string) => Promise<ArrayBuffer>;
      writeFile: (path: string, data: ArrayBuffer) => Promise<boolean>;
    };
  }
}
