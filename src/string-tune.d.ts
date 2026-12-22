import "react"

/* StringTune reads plain attributes: string, string-id, string-strength and so on. */
declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface HTMLAttributes<T> {
    string?: string
    [key: `string-${string}`]: string | undefined
  }
}
