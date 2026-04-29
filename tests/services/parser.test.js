// tests/services/parser.test.js
import { describe, it, expect, vi } from 'vitest'

vi.mock('mammoth', () => ({
  default: {
    extractRawText: vi.fn().mockResolvedValue({ value: 'Extracted docx text' }),
  },
}))

vi.mock('pdfjs-dist', () => {
  const mockPage = {
    getTextContent: vi.fn().mockResolvedValue({
      items: [{ str: 'Extracted ' }, { str: 'PDF text' }],
    }),
  }
  const mockDoc = {
    numPages: 1,
    getPage: vi.fn().mockResolvedValue(mockPage),
  }
  return {
    getDocument: vi.fn().mockReturnValue({ promise: Promise.resolve(mockDoc) }),
    GlobalWorkerOptions: { workerSrc: '' },
  }
})

describe('parseUploadedFile', () => {
  it('extracts text from a .docx file using mammoth', async () => {
    const { parseUploadedFile } = await import('../../src/services/parser.js')
    const file = new File(['dummy'], 'brief.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
    const result = await parseUploadedFile(file)
    expect(result).toBe('Extracted docx text')
  })

  it('extracts text from a .pdf file using pdf.js', async () => {
    const { parseUploadedFile } = await import('../../src/services/parser.js')
    const file = new File(['dummy'], 'brief.pdf', { type: 'application/pdf' })
    const result = await parseUploadedFile(file)
    expect(result).toContain('Extracted')
    expect(result).toContain('PDF text')
  })

  it('throws on unsupported file type', async () => {
    const { parseUploadedFile } = await import('../../src/services/parser.js')
    const file = new File(['dummy'], 'brief.txt', { type: 'text/plain' })
    await expect(parseUploadedFile(file)).rejects.toThrow('Unsupported file type')
  })
})
