import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { SlotFitMode, SlotRotation } from '../../domain/entities/slot'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

const MAX_RENDER_CACHE_ENTRIES = 36

export interface PdfRenderRequest {
  location: string
  page: number
  canvas: HTMLCanvasElement
  maxWidth: number
  maxHeight: number
  zoom?: number
  rotation?: SlotRotation
  fitMode?: SlotFitMode
  prefetch?: boolean
}

interface CachedPageFrame {
  offscreen: HTMLCanvasElement
  cssWidth: number
  cssHeight: number
  totalPages: number
}

export class PdfRenderer {
  private readonly documentCache = new Map<string, Promise<PDFDocumentProxy>>()
  private readonly frameCache = new Map<string, CachedPageFrame>()
  private readonly inflightPrefetch = new Map<string, Promise<CachedPageFrame | null>>()
  private readonly activeTasks = new WeakMap<HTMLCanvasElement, RenderTask>()
  private readonly latestRequestToken = new WeakMap<HTMLCanvasElement, number>()
  private requestCounter = 0
  private activeForegroundRenders = 0
  private prefetchChain: Promise<void> = Promise.resolve()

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

    const token = ++this.requestCounter
    this.latestRequestToken.set(canvas, token)

    const doc = await this.loadDocument(location)
    if (this.latestRequestToken.get(canvas) !== token) {
      return { totalPages: doc.numPages }
    }

    const totalPages = doc.numPages
    const safePage = Math.min(Math.max(1, page), totalPages)
    const cacheKey = buildCacheKey({
      location,
      page: safePage,
      maxWidth,
      maxHeight,
      zoom,
      rotation,
      fitMode,
    })

    const cachedFrame = this.frameCache.get(cacheKey)
    if (cachedFrame) {
      // Touch entry for LRU order
      this.frameCache.delete(cacheKey)
      this.frameCache.set(cacheKey, cachedFrame)
      blitFrameToCanvas(cachedFrame, canvas)
      if (request.prefetch !== false) {
        this.prefetchAdjacentPages(doc, safePage, request)
      }
      return { totalPages }
    }

    const previousTask = this.activeTasks.get(canvas)
    if (previousTask) {
      previousTask.cancel()
    }

    this.activeForegroundRenders += 1
    let frame: CachedPageFrame | null = null
    try {
      const inflight = this.inflightPrefetch.get(cacheKey)
      frame = inflight
        ? await inflight
        : await this.renderToOffscreen(doc, safePage, request, (task) => {
            this.activeTasks.set(canvas, task)
          })
    } finally {
      this.activeForegroundRenders = Math.max(0, this.activeForegroundRenders - 1)
    }

    if (this.latestRequestToken.get(canvas) !== token || !frame) {
      return { totalPages }
    }

    this.storeInCache(cacheKey, frame)
    blitFrameToCanvas(frame, canvas)
    if (request.prefetch !== false) {
      this.prefetchAdjacentPages(doc, safePage, request)
    }
    return { totalPages }
  }

  async disposeDocument(location: string): Promise<void> {
    for (const key of this.frameCache.keys()) {
      if (key.startsWith(`${location}|`)) {
        this.frameCache.delete(key)
      }
    }
    const cached = this.documentCache.get(location)
    if (!cached) return
    this.documentCache.delete(location)
    const doc = await cached.catch(() => null)
    await doc?.cleanup()
  }

  private prefetchAdjacentPages(
    doc: PDFDocumentProxy,
    currentPage: number,
    request: PdfRenderRequest,
  ): void {
    const candidates = [currentPage + 1, currentPage + 2, currentPage + 3, currentPage - 1].filter(
      (p) => p >= 1 && p <= doc.numPages,
    )

    for (const targetPage of candidates) {
      const key = buildCacheKey({
        location: request.location,
        page: targetPage,
        maxWidth: request.maxWidth,
        maxHeight: request.maxHeight,
        zoom: request.zoom ?? 1,
        rotation: request.rotation ?? 0,
        fitMode: request.fitMode ?? 'page',
      })
      if (this.frameCache.has(key) || this.inflightPrefetch.has(key)) continue

      // Jalankan prefetch berurutan agar tidak berebut worker dengan halaman utama yang aktif
      const promise = this.prefetchChain
        .then(async () => {
          if (this.activeForegroundRenders > 0 || this.frameCache.has(key)) {
            return null
          }
          const frame = await this.renderToOffscreen(doc, targetPage, request)
          if (frame) {
            this.storeInCache(key, frame)
          }
          return frame
        })
        .catch(() => null)
        .finally(() => {
          this.inflightPrefetch.delete(key)
        })

      this.inflightPrefetch.set(key, promise)
      this.prefetchChain = promise.then(() => undefined)
    }
  }

  private async renderToOffscreen(
    doc: PDFDocumentProxy,
    pageNumber: number,
    request: PdfRenderRequest,
    onTaskCreated?: (task: RenderTask) => void,
  ): Promise<CachedPageFrame | null> {
    const { maxWidth, maxHeight, zoom = 1, rotation = 0, fitMode = 'page' } = request
    const pdfPage = await doc.getPage(pageNumber)

    const totalRotation = (pdfPage.rotate + rotation) % 360
    const baseViewport = pdfPage.getViewport({ scale: 1, rotation: totalRotation })
    const scaleX = maxWidth > 0 ? maxWidth / baseViewport.width : 1
    const scaleY = maxHeight > 0 ? maxHeight / baseViewport.height : 1
    const baseFitScale = fitMode === 'width' ? scaleX : Math.min(scaleX, scaleY)
    const finalScale = Math.max(0.1, baseFitScale * zoom)
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    const dpr = maxWidth <= 640 ? Math.min(rawDpr, 1.5) : Math.min(rawDpr, 2)

    const cssViewport = pdfPage.getViewport({ scale: finalScale, rotation: totalRotation })
    const renderViewport = pdfPage.getViewport({ scale: finalScale * dpr, rotation: totalRotation })

    const offscreen = document.createElement('canvas')
    offscreen.width = Math.max(1, Math.floor(renderViewport.width))
    offscreen.height = Math.max(1, Math.floor(renderViewport.height))

    const ctx = offscreen.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context tidak tersedia.')
    }

    const renderTask = pdfPage.render({
      canvasContext: ctx,
      canvas: offscreen,
      viewport: renderViewport,
    })
    onTaskCreated?.(renderTask)

    try {
      await renderTask.promise
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === 'RenderingCancelledException' ||
          error.message.includes('Rendering cancelled'))
      ) {
        return null
      }
      throw error
    }

    return {
      offscreen,
      cssWidth: Math.floor(cssViewport.width),
      cssHeight: Math.floor(cssViewport.height),
      totalPages: doc.numPages,
    }
  }

  private storeInCache(key: string, frame: CachedPageFrame): void {
    if (this.frameCache.has(key)) {
      this.frameCache.delete(key)
    } else if (this.frameCache.size >= MAX_RENDER_CACHE_ENTRIES) {
      const oldestKey = this.frameCache.keys().next().value
      if (oldestKey) {
        this.frameCache.delete(oldestKey)
      }
    }
    this.frameCache.set(key, frame)
  }
}

function blitFrameToCanvas(frame: CachedPageFrame, target: HTMLCanvasElement): void {
  target.width = frame.offscreen.width
  target.height = frame.offscreen.height
  target.style.width = `${frame.cssWidth}px`
  target.style.height = `${frame.cssHeight}px`
  const ctx = target.getContext('2d')
  if (ctx) {
    ctx.drawImage(frame.offscreen, 0, 0)
  }
}

function buildCacheKey(params: {
  location: string
  page: number
  maxWidth: number
  maxHeight: number
  zoom: number
  rotation: SlotRotation
  fitMode: SlotFitMode
}): string {
  return `${params.location}|${params.page}|${params.maxWidth}x${params.maxHeight}|${params.zoom}|${params.rotation}|${params.fitMode}`
}
