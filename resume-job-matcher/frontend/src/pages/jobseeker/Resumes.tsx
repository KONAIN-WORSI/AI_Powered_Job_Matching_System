import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { Check, Eye, FileText, PencilLine, Trash2, X } from 'lucide-react'
import { deleteResume, listResumes, updateResume } from '../../api/resumes'
import type { Resume } from '../../types/resume'
import { Toast, type ToastMessage } from '../../components/common/Toast'
import { ResumePreviewDialog } from '../../components/jobseeker/ResumePreviewDialog'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog'
import { Input } from '../../components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table'

function uploadedDate(date: string) {
  const value = new Date(date)
  if (!Number.isFinite(value.getTime())) return '—'
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(value)
}

function resumeErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data
    if (typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string') {
      return data.error
    }
  }
  return fallback
}

export function ResumeManagement({ onChanged }: { onChanged: () => void }) {
  const [resumes, setResumes] = useState<Resume[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Resume | null>(null)
  const [previewTarget, setPreviewTarget] = useState<Resume | null>(null)
  const [title, setTitle] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const loadResumes = useCallback(async () => {
    try {
      setResumes(await listResumes())
      setLoadError(false)
    } catch {
      setLoadError(true)
      setToast({ type: 'error', text: 'We couldn’t load your resumes. Please try again.' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    listResumes()
      .then((data) => {
        if (active) setResumes(data)
      })
      .catch(() => {
        if (active) {
          setLoadError(true)
          setToast({ type: 'error', text: 'We couldn’t load your resumes. Please try again.' })
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function saveTitle(resume: Resume) {
    if (!title.trim()) return
    setBusyId(resume.id)
    try {
      await updateResume(resume.id, { title: title.trim() })
      setEditingId(null)
      setToast({ type: 'success', text: 'Resume title updated.' })
      await loadResumes()
      onChanged()
    } catch {
      setToast({ type: 'error', text: 'The resume title could not be updated.' })
    } finally {
      setBusyId(null)
    }
  }

  async function setPrimary(resume: Resume) {
    setBusyId(resume.id)
    try {
      await updateResume(resume.id, { is_primary: true })
      setToast({ type: 'success', text: 'Primary resume updated.' })
      await loadResumes()
      onChanged()
    } catch {
      setToast({ type: 'error', text: 'The primary resume could not be updated.' })
    } finally {
      setBusyId(null)
    }
  }

  async function removeResume() {
    if (!deleteTarget) return
    const target = deleteTarget
    setBusyId(target.id)
    try {
      await deleteResume(target.id)
      setDeleteTarget(null)
      setToast({ type: 'success', text: 'Resume deleted.' })
      await loadResumes()
      onChanged()
    } catch (error) {
      setToast({ type: 'error', text: resumeErrorMessage(error, 'The resume could not be deleted.') })
    } finally {
      setBusyId(null)
    }
  }

  function retryLoad() {
    setLoading(true)
    void loadResumes()
  }

  return (
    <>
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <header>
          <p className="mw-section-kicker">Documents</p>
          <h2 className="m-0 font-heading text-2xl font-normal">My resumes</h2>
        </header>

        <section aria-label="Resume versions" className="border border-border bg-card">
          {loading ? (
            <div aria-label="Loading resumes" className="grid gap-3 p-5" role="status">
              {[1, 2, 3].map((item) => <div className="h-11 animate-pulse bg-muted" key={item} />)}
            </div>
          ) : loadError ? (
            <div className="grid justify-items-center gap-3 px-5 py-12 text-center">
              <p className="m-0 text-sm text-muted-foreground">Your resume versions could not be loaded.</p>
              <Button onClick={retryLoad} size="sm" type="button" variant="outline">Try again</Button>
            </div>
          ) : resumes.length === 0 ? (
            <div className="grid justify-items-center gap-3 px-5 py-12 text-center">
              <FileText aria-hidden="true" className="size-6 text-muted-foreground" strokeWidth={1.5} />
              <p className="m-0 text-sm text-muted-foreground">Uploaded resumes will appear here.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Title</TableHead>
                  <TableHead>Date uploaded</TableHead>
                  <TableHead>Primary status</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resumes.map((resume) => (
                  <TableRow key={resume.id}>
                    <TableCell className="max-w-64 pl-5">
                      {editingId === resume.id ? (
                        <Input
                          aria-label={`Rename ${resume.title}`}
                          autoFocus
                          maxLength={120}
                          onChange={(event) => setTitle(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault()
                              void saveTitle(resume)
                            }
                            if (event.key === 'Escape') setEditingId(null)
                          }}
                          value={title}
                        />
                      ) : (
                        <span className="flex items-center gap-2 overflow-hidden font-medium">
                          <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                          <span className="truncate">{resume.title}</span>
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{uploadedDate(resume.created_at)}</TableCell>
                    <TableCell>
                      {resume.is_primary
                        ? <Badge className="gap-1" variant="secondary"><Check aria-hidden="true" className="size-3" strokeWidth={1.5} />Primary</Badge>
                        : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="pr-5">
                      <div className="flex justify-end gap-1">
                        {editingId === resume.id ? (
                          <>
                            <Button aria-label={`Save title for ${resume.title}`} disabled={busyId === resume.id || !title.trim()} onClick={() => void saveTitle(resume)} size="icon-sm" title="Save title" type="button" variant="ghost">
                              <Check aria-hidden="true" strokeWidth={1.5} />
                            </Button>
                            <Button aria-label="Cancel rename" disabled={busyId === resume.id} onClick={() => setEditingId(null)} size="icon-sm" title="Cancel" type="button" variant="ghost">
                              <X aria-hidden="true" strokeWidth={1.5} />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button aria-label={`Preview ${resume.title}`} onClick={() => setPreviewTarget(resume)} size="icon-sm" title="Preview" type="button" variant="ghost">
                              <Eye aria-hidden="true" strokeWidth={1.5} />
                            </Button>
                            <Button aria-label={`Rename ${resume.title}`} disabled={busyId === resume.id} onClick={() => { setEditingId(resume.id); setTitle(resume.title) }} size="icon-sm" title="Rename" type="button" variant="ghost">
                              <PencilLine aria-hidden="true" strokeWidth={1.5} />
                            </Button>
                            {!resume.is_primary && <Button disabled={busyId === resume.id} onClick={() => void setPrimary(resume)} size="sm" type="button" variant="outline">Set as primary</Button>}
                            <Button aria-label={`Delete ${resume.title}`} className="text-destructive hover:text-destructive" disabled={busyId === resume.id} onClick={() => setDeleteTarget(resume)} size="icon-sm" title="Delete" type="button" variant="ghost">
                              <Trash2 aria-hidden="true" strokeWidth={1.5} />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      </div>

      <Dialog onOpenChange={(open) => { if (!open) setDeleteTarget(null) }} open={deleteTarget !== null}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this resume?</DialogTitle>
            <DialogDescription>“{deleteTarget?.title}” will be permanently removed. This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button disabled={busyId !== null} onClick={() => setDeleteTarget(null)} type="button" variant="outline">Cancel</Button>
            <Button className="bg-destructive text-white hover:bg-destructive/90" disabled={busyId !== null} onClick={() => void removeResume()} type="button">
              {busyId === deleteTarget?.id ? 'Deleting…' : 'Delete resume'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ResumePreviewDialog onClose={() => setPreviewTarget(null)} resume={previewTarget} />
      <Toast message={toast} onClose={() => setToast(null)} />
    </>
  )
}
