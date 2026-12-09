export interface FileWithStatus {
  file: File
  id: string
  status: 'uploading' | 'uploaded' | 'error'
  uploadedUrl?: string
  uploadedPathname?: string
  error?: string
}

export const FILE_UPLOAD_CONFIG = {
  maxSize: '8MB',
  types: ['image', 'application/pdf', 'text/csv', 'text/plain'],
  acceptPattern: 'image/png,image/jpeg,image/webp,image/gif,application/pdf,.csv,text/csv,.txt,text/plain'
} as const

export function getFileIcon(mimeType: string, fileName?: string): string {
  if (mimeType.startsWith('image/')) return 'i-bx24-outline-image'
  if (mimeType === 'application/pdf') return 'i-bx24-outline-file'
  if (mimeType === 'text/csv' || fileName?.endsWith('.csv')) return 'i-lucide-file-spreadsheet'
  return 'i-bx24-outline-file'
}

export function removeRandomSuffix(filename: string): string {
  return filename.replace(/^(.+)-[a-zA-Z0-9]+(\.[^.]+)$/, '$1$2')
}
