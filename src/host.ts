export type PluginHostApi = {
  readCurrentPage?(): Promise<{
    content?: string;
    isReadOnly?: boolean;
  }>;
  writeCurrentPage(content: string): Promise<void>;
};

declare global {
  interface Window {
    daibase?: PluginHostApi;
  }
}

export function getPluginHost(): PluginHostApi | undefined {
  return window.daibase;
}
