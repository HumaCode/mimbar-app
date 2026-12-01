import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { SlotFitMode, SlotRotation } from '../../domain/entities/slot'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export interface PdfRenderRequest {
  location: string
  page: number
  canvas: HTMLCanvasElement
  maxWidth: number
  maxHeight: number
  zoom?: number
  rotation?: SlotRotation
  fitMode?: SlotFitMode
}

export class PdfRenderer {
  private readonly documentCache = new Map<string, Promise<PDFDocumentProxy>>()
  private readonly activeTasks = new WeakMap<HTMLCanvasElement, RenderTask>()

  async loadDocument(location: string): Promise<PDFDocumentProxy> {
    let cached = this.documentCache.get(location)
    if (!cached) {
      const loadingTask = pdfjsLib.getDocument({
        url: location,
      })
      cached = loadingTask.promise.catch((error) => {
        this.documentCache.delete(location)
        throw error
      })
      this.documentCache.set(location, cached)
    }
    return cached
  }

  async getTotalPages(location: string): Promise<number> {
    const doc = await this.loadDocument(location)
    return doc.numPages
  }

  async renderPage(request: PdfRenderRequest): Promise<{ totalPages: number }> {
    const {
      location,
      page,
      canvas,
      maxWidth,
      maxHeight,
      zoom = 1,
      rotation = 0,
      fitMode = 'page',
    } = request
    const doc = await this.loadDocument(location)
    const totalPages = doc.numPages
    const safePage = Math.min(Math.max(1, page), totalPages)
    const pdfPage = await doc.getPage(safePage)

    const previousTask = this.activeTasks.get(canvas)
    if (previousTask) {
      previousTask.cancel()
    }

    const totalRotation = (pdfPage.rotate + rotation) % 360
    const baseViewport = pdfPage.getViewport({ scale: 1, rotation: totalRotation })
    const scaleX = maxWidth > 0 ? maxWidth / baseViewport.width : 1
    const scaleY = maxHeight > 0 ? maxHeight / baseViewport.height : 1
    const baseFitScale = fitMode === 'width' ? scaleX : Math.min(scaleX, scaleY)
    const finalScale = Math.max(0.1, baseFitScale * zoom)
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1

    const cssViewport = pdfPage.getViewport({ scale: finalScale, rotation: totalRotation })
    const renderViewport = pdfPage.getViewport({ scale: finalScale * dpr, rotation: totalRotation })

    canvas.width = Math.max(1, Math.floor(renderViewport.width))
    canvas.height = Math.max(1, Math.floor(renderViewport.height))
    canvas.style.width = `${Math.floor(cssViewport.width)}px`
    canvas.style.height = `${Math.floor(cssViewport.height)}px`

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context tidak tersedia.')
    }

    const renderTask = pdfPage.render({
      canvasContext: ctx,
      canvas,
      viewport: renderViewport,
    })
    this.activeTasks.set(canvas, renderTask)

    try {
      await renderTask.promise
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === 'RenderingCancelledException' ||
          error.message.includes('Rendering cancelled'))
      ) {
        return { totalPages }
      }
      throw error
    } finally {
      if (this.activeTasks.get(canvas) === renderTask) {
        this.activeTasks.delete(canvas)
      }
    }

    return { totalPages }
  }

  async disposeDocument(location: string): Promise<void> {
    const cached = this.documentCache.get(location)
    if (!cached) return
    this.documentCache.delete(location)
    const doc = await cached.catch(() => null)
    await doc?.cleanup()
  }
}
