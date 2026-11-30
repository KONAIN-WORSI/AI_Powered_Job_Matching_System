import { apiClient } from './axios'
import type { Resume } from '../types/resume'

export interface DashboardData {
  full_name: string
  headline: string
  city: string
  primary_resume: Pick<Resume, 'id' | 'title' | 'file' | 'extracted_skills' | 'created_at'> | null
}

export interface JobSeekerProfile {
  full_name: string
  headline: string | null
  country: string | null
  city: string | null
  years_experience: number | null
  bio: string | null
}

function unwrapPayload<T>(data: T | { payload: T }): T {
  if (typeof data === 'object' && data !== null && 'payload' in data) {
    return data.payload
  }
  return data as T
}

export async function getDashboard(): Promise<DashboardData> {
  const response = await apiClient.get<{ payload: DashboardData }>('/auth/dashboard/')
  return response.data.payload
}

export async function getProfile(): Promise<JobSeekerProfile> {
  const response = await apiClient.get<JobSeekerProfile | { payload: JobSeekerProfile }>('/auth/profile/')
  return unwrapPayload(response.data)
}

export async function updateProfile(profile: JobSeekerProfile): Promise<JobSeekerProfile> {
  const response = await apiClient.patch<JobSeekerProfile | { payload: JobSeekerProfile }>('/auth/profile/', profile)
  return unwrapPayload(response.data)
}
