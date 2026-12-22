export {}
declare global {
  interface Window {
    AurelGlass: {
      mount(element: Element): () => void
      setAmbient(element: Element, level: number): void
      lensSupported: boolean
    }
  }
}
