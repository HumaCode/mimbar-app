export interface OutputWindowPort {
  open(displayId?: number | null): Promise<void> | void
  close(): Promise<void> | void
}
