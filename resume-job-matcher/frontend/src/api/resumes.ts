import { apiClient } from './axios'
import type { Resume } from '../types/resume'

export interface ResumeUploadResponse {
  message: string
  payload: {
    id: number
    title: string
    file: string
    extracted_skills: string[]
    is_primary: boolean
    created_at: string
  }
}

export type ResumeProcessingStage =
  | 'upload'
  | 'extract_text'
  | 'identify_skills'
  | 'build_match_profile'
  | 'save_resume'
  | 'complete'

export async function listResumes(): Promise<Resume[]> {
  const response = await apiClient.get<Resume[]>('/resumes/resumes/')
  return response.data
}

export async function updateResume(id: number, changes: { title?: string; is_primary?: boolean }): Promise<Resume> {
  const response = await apiClient.patch<Resume>(`/resumes/resumes/${id}/`, changes)
  return response.data
}

export async function previewResume(id: number, signal?: AbortSignal): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/resumes/resumes/${id}/preview/`, {
    responseType: 'blob',
    signal,
  })
  return response.data
}

export async function deleteResume(id: number): Promise<void> {
  await apiClient.delete(`/resumes/resumes/${id}/delete/`)
}

export async function uploadResume(file: File, isPrimary = false): Promise<ResumeUploadResponse> {
  const body = new FormData()
  body.append('file', file)
  body.append('is_primary', String(isPrimary))
  const response = await apiClient.post<ResumeUploadResponse>('/resumes/resumes/upload/', body, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}

export function uploadResumeWithProgress(
  file: File,
  isPrimary: boolean,
  onUploadProgress: (percent: number) => void,
  onStageChange: (stage: ResumeProcessingStage) => void,
): Promise<ResumeUploadResponse> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    const formData = new FormData()
    const baseURL = apiClient.defaults.baseURL?.replace(/\/$/, '') ?? ''
    let responseOffset = 0
    let responseRemainder = ''
    let uploadedResume: ResumeUploadResponse['payload'] | null = null
    let processingError: string | null = null

    formData.append('file', file)
    formData.append('is_primary', String(isPrimary))

    request.open('POST', `${baseURL}/resumes/resumes/upload/progress/`)
    const token = localStorage.getItem('access_token')
    if (token) request.setRequestHeader('Authorization', `Bearer ${token}`)

    const readEvents = (finalChunk = false) => {
      responseRemainder += request.responseText.slice(responseOffset)
      responseOffset = request.responseText.length
      const blocks = responseRemainder.split(/\r?\n\r?\n/)
      responseRemainder = blocks.pop() ?? ''
      if (finalChunk && responseRemainder.trim()) {
        blocks.push(responseRemainder)
        responseRemainder = ''
      }

      for (const block of blocks) {
        const data = block.split(/\r?\n/).find((line) => line.startsWith('data:'))?.slice(5).trim()
        if (!data) continue
        try {
          const event = JSON.parse(data) as {
            type?: string
            stage?: ResumeProcessingStage
            payload?: ResumeUploadResponse['payload']
            message?: string
          }
          if (event.type === 'stage' && event.stage) onStageChange(event.stage)
          if (event.type === 'complete' && event.payload) uploadedResume = event.payload
          if (event.type === 'error') processingError = event.message ?? 'Resume processing failed.'
        } catch {
          processingError = 'The server returned an invalid progress update.'
        }
      }
    }

    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && event.total > 0) {
        onUploadProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
      }
    })
    request.addEventListener('readystatechange', () => {
      if (request.readyState === XMLHttpRequest.LOADING) readEvents()
    })
    request.addEventListener('progress', () => readEvents())
    request.addEventListener('load', () => {
      readEvents(true)
      if (request.status < 200 || request.status >= 300) {
        try {
          const body = JSON.parse(request.responseText) as { error?: string; detail?: string }
          reject(new Error(body.error ?? body.detail ?? `Upload failed (${request.status}).`))
        } catch {
          reject(new Error(`Upload failed (${request.status}).`))
        }
        return
      }
      if (processingError) {
        reject(new Error(processingError))
        return
      }
      if (!uploadedResume) {
        reject(new Error('The server finished without returning the processed resume.'))
        return
      }
      onStageChange('complete')
      resolve({ message: 'Resume uploaded and analyzed.', payload: uploadedResume })
    })
    request.addEventListener('error', () => reject(new Error('The resume upload could not reach the server.')))
    request.addEventListener('abort', () => reject(new Error('The resume upload was cancelled.')))
    request.send(formData)
  })
}
