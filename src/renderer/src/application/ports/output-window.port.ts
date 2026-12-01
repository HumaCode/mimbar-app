export interface OutputWindowPort {
  open(): Promise<void> | void
  close(): Promise<void> | void
}

