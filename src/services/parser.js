// src/services/parser.js
import mammoth from 'mammoth'
import * as pdfjsLib from 'pdfjs-dist'

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const PDF_MIME = 'application/pdf'

async function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = reject
    reader.readAsArrayBuffer(file)
  })
}

async function parseDocx(file) {
  const arrayBuffer = await readAsArrayBuffer(file)
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result.value
}

async function parsePdf(file) {
  const arrayBuffer = await readAsArrayBuffer(file)
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const textParts = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    textParts.push(content.items.map(item => item.str).join(''))
  }
  return textParts.join('\n')
}

export async function parseUploadedFile(file) {
  if (file.type === DOCX_MIME) return parseDocx(file)
  if (file.type === PDF_MIME) return parsePdf(file)
  throw new Error(`Unsupported file type: ${file.type}`)
}
