declare global {
  interface Window {
    qortalRequest?: (args: any) => Promise<any>;
  }
}
export {};
