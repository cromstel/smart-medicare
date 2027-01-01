import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '@/services/api';
import { Skeleton } from '@/components/ui/skeleton';
import { useAudit } from '@/contexts/AuditContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Download, MoreHorizontal, FileText, RefreshCw, Eye, Edit2, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { exportToCSV } from '@/utils/csv';
import { format } from 'date-fns';

interface ClinicalNote {
  id: string;
  patientId: string;
  patientName: string;
  authorId: string;
  authorName: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

interface Patient {
  id: string;
  name: string;
  patientId: string;
}

const SOAPTabs = () => (
  <Tabs defaultValue="subjective" className="w-full">
    <TabsList className="grid w-full grid-cols-4">
      <TabsTrigger value="subjective">Subjective</TabsTrigger>
      <TabsTrigger value="objective">Objective</TabsTrigger>
      <TabsTrigger value="assessment">Assessment</TabsTrigger>
      <TabsTrigger value="plan">Plan</TabsTrigger>
    </TabsList>
    <TabsContent value="subjective">
      <Label className="block mb-1">Subjective (Patient History, Symptoms)</Label>
      <textarea
        placeholder="Patient's reported symptoms, history, concerns..."
        className="w-full min-h-[120px] p-2 border border-input bg-background rounded-md text-sm font-mono resize-none"
      />
    </TabsContent>
    <TabsContent value="objective">
      <Label className="block mb-1">Objective (Exam Findings, Vitals, Labs)</Label>
      <textarea
        placeholder="Physical exam findings, vital signs, lab results..."
        className="w-full min-h-[120px] p-2 border border-input bg-background rounded-md text-sm font-mono resize-none"
      />
    </TabsContent>
    <TabsContent value="assessment">
      <Label className="block mb-1">Assessment (Diagnosis, Clinical Impression)</Label>
      <textarea
        placeholder="Clinical assessment, differential diagnosis..."
        className="w-full min-h-[120px] p-2 border border-input bg-background rounded-md text-sm font-mono resize-none"
      />
    </TabsContent>
    <TabsContent value="plan">
      <Label className="block mb-1">Plan (Treatment, Follow-up, Referrals)</Label>
      <textarea
        placeholder="Treatment plan, medications, follow-up instructions..."
        className="w-full min-h-[120px] p-2 border border-input bg-background rounded-md text-sm font-mono resize-none"
      />
    </TabsContent>
  </Tabs>
);

const NoteForm = ({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  loading,
  patientId,
  patients,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => Promise<void>;
  initialData?: Partial<ClinicalNote> | null;
  loading: boolean;
  patientId: string;
  patients: Patient[];
}) => {
  const [formData, setFormData] = useState({
    patientId: patientId || '',
    content: '',
    tags: [] as string[],
    newTag: '',
  });
  const [activeTab, setActiveTab] = useState<'soap' | 'free'>('soap');

  useEffect(() => {
    if (initialData) {
      setFormData({
        patientId: initialData.patientId || patientId || '',
        content: initialData.content || '',
        tags: initialData.tags || [],
        newTag: '',
      });
    } else {
      setFormData({
        patientId: patientId || '',
        content: '',
        tags: [],
        newTag: '',
      });
    }
  }, [initialData, patientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  const addTag = () => {
    const tag = formData.newTag.trim();
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, tag], newTag: '' }));
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tagToRemove) }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Clinical Note' : 'Create Clinical Note'}</DialogTitle>
          <DialogDescription>
            Document clinical encounters using SOAP format or free-text notes.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <div className="space-y-2">
            <Label htmlFor="patientId">Patient *</Label>
            <Select value={formData.patientId} onValueChange={(v) => setFormData(prev => ({ ...prev, patientId: v }))} required>
              <SelectTrigger>
                <SelectValue placeholder="Select patient" />
              </SelectTrigger>
              <SelectContent>
                {patients.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.patientId})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2 border-b pb-2">
            <Button type="button" variant={activeTab === 'soap' ? 'default' : 'outline'} onClick={() => setActiveTab('soap')}>
              SOAP Format
            </Button>
            <Button type="button" variant={activeTab === 'free' ? 'default' : 'outline'} onClick={() => setActiveTab('free')}>
              Free Text
            </Button>
          </div>

          {activeTab === 'soap' ? (
            <SOAPTabs />
          ) : (
            <div className="space-y-2">
              <Label htmlFor="content">Clinical Note *</Label>
              <textarea
                id="content"
                value={formData.content}
                onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                className="w-full min-h-[200px] p-2 border border-input bg-background rounded-md text-sm font-mono resize-none"
                placeholder="Enter clinical note..."
                required
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-2">
              {formData.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1">
                  {tag}
                  <button type="button" onClick={() => removeTag(tag)} className="ml-1 p-0 hover:bg-destructive/10">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              <div className="flex gap-2 items-center">
                <Input
                  value={formData.newTag}
                  onChange={(e) => setFormData(prev => ({ ...prev, newTag: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  placeholder="Add tag..."
                  className="w-48"
                />
                <Button type="button" variant="outline" size="sm" onClick={addTag}>
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : initialData ? 'Update Note' : 'Create Note'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default function ClinicalNotesPage() {
  const { hasPermission } = useAuth();
  const { logAction } = useAudit();
  const [searchParams, setSearchParams] = useSearchParams();

  const apiAny = api as any;

  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [authorFilter, setAuthorFilter] = useState(searchParams.get('author') || '');

  const [patients, setPatients] = useState<Patient[]>([]);
  const [notes, setNotes] = useState<ClinicalNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<ClinicalNote | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingNote, setViewingNote] = useState<ClinicalNote | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);

  const canView = hasPermission('patients:view');
  const canAdd = hasPermission('patients:add');
  const canEdit = hasPermission('patients:edit');

  const fetchPatients = useCallback(async () => {
    try {
      const res = await apiAny.get('/api/patients?limit=200');
      setPatients(res.data.data.map((p: any) => ({
        id: p.id,
        name: `${p.first_name} ${p.last_name}`,
        patientId: p.patient_id,
      })));
    } catch (err) {
      console.error('Failed to fetch patients:', err);
    }
  }, [apiAny]);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.set('search', searchTerm);
      if (authorFilter) params.set('author', authorFilter);
      params.set('limit', '100');

      const res = await apiAny.get(`/api/clinical-notes?${params.toString()}`);
      setNotes(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch notes:', err);
      toast.error('Failed to load clinical notes');
    } finally {
      setLoading(false);
    }
  }, [apiAny, searchTerm, authorFilter]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const handleCreate = async (data: any) => {
    setSubmitting(true);
    try {
      await apiAny.post('/api/clinical-notes', data);
      toast.success('Clinical note created successfully');
      logAction('CREATE', 'clinical_notes', { recordId: data.patientId, newValue: 'Clinical note created' });
      setDialogOpen(false);
      fetchNotes();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create note');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (data: any) => {
    setSubmitting(true);
    try {
      await apiAny.put(`/api/clinical-notes/${editingNote?.id}`, data);
      toast.success('Clinical note updated successfully');
      logAction('UPDATE', 'clinical_notes', { recordId: editingNote?.id, newValue: 'Clinical note updated' });
      setEditDialogOpen(false);
      fetchNotes();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update note');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!noteToDelete) return;
    try {
      await apiAny.delete(`/api/clinical-notes/${noteToDelete}`);
      toast.success('Clinical note deleted successfully');
      logAction('DELETE', 'clinical_notes', { recordId: noteToDelete, newValue: 'Clinical note deleted' });
      setDeleteDialogOpen(false);
      fetchNotes();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete note');
    }
  };

  const handleExport = () => {
    exportToCSV('clinical-notes-export', notes.map(n => ({
      ...n,
      tags: n.tags.join('; '),
    })));
  };

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">Access Denied</h3>
              <p className="text-sm text-muted-foreground mt-2">
                You don't have permission to view clinical notes.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Clinical Notes</h1>
          <p className="text-muted-foreground mt-1">
            Document and manage patient clinical encounters using SOAP or free-text format.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExport} disabled={notes.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          {canAdd && (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New Note
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between">
            <span>Clinical Notes ({notes.length})</span>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Search notes..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSearchParams(prev => {
                    const next = new URLSearchParams(prev);
                    if (e.target.value) next.set('search', e.target.value);
                    else next.delete('search');
                    return next;
                  });
                }}
                className="w-64"
              />
              <Select value={authorFilter} onValueChange={(v) => {
                setAuthorFilter(v);
                setSearchParams(prev => {
                  const next = new URLSearchParams(prev);
                  if (v) next.set('author', v);
                  else next.delete('author');
                  return next;
                });
              }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Authors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Authors</SelectItem>
                  {Array.from(new Set(notes.map(n => n.authorName))).map(a => (
                    <SelectItem key={a} value={a}>{a}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={fetchNotes} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : notes.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">No clinical notes found</h3>
              <p className="text-sm text-muted-foreground mt-2">
                {canAdd ? 'Create the first clinical note to get started.' : 'No clinical notes available.'}
              </p>
              {canAdd && (
                <Button onClick={() => setDialogOpen(true)} className="mt-4">
                  <Plus className="mr-2 h-4 w-4" />
                  New Note
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-40">Patient</TableHead>
                    <TableHead className="w-36">Author</TableHead>
                    <TableHead className="w-48">Created</TableHead>
                    <TableHead>Content Preview</TableHead>
                    <TableHead className="w-40">Tags</TableHead>
                    <TableHead className="w-32">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notes.map((note) => (
                    <TableRow key={note.id}>
                      <TableCell className="font-medium">{note.patientName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{note.authorName}</TableCell>
                      <TableCell className="font-mono text-sm">{format(new Date(note.createdAt), 'MMM d, yyyy HH:mm')}</TableCell>
                      <TableCell className="max-w-xs truncate font-mono text-sm">{note.content.substring(0, 100)}...</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {note.tags.slice(0, 3).map(tag => (
                            <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                          ))}
                          {note.tags.length > 3 && (
                            <Badge variant="outline" className="text-xs">+{note.tags.length - 3}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => {
                              setViewingNote(note);
                              setViewDialogOpen(true);
                            }}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            {canEdit && (
                              <DropdownMenuItem onClick={() => {
                                setEditingNote(note);
                                setEditDialogOpen(true);
                              }}>
                                <Edit2 className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                            )}
                            {canEdit && (
                              <DropdownMenuItem onClick={() => {
                                setNoteToDelete(note.id);
                                setDeleteDialogOpen(true);
                              }} className="text-destructive focus:text-destructive">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <NoteForm
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleCreate}
        patientId={''}
        patients={patients}
        loading={submitting}
      />

      <NoteForm
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSubmit={handleUpdate}
        initialData={editingNote}
        patientId={''}
        patients={patients}
        loading={submitting}
      />

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewingNote?.patientName}'s Clinical Note</DialogTitle>
            <DialogDescription>{format(new Date(viewingNote?.createdAt || ''), 'MMMM d, yyyy HH:mm')} by {viewingNote?.authorName}</DialogDescription>
          </DialogHeader>
          <div className="p-4 space-y-4">
            <div className="flex flex-wrap gap-2">
              {viewingNote?.tags.map(tag => (
                <Badge key={tag} variant="secondary">{tag}</Badge>
              ))}
            </div>
            <div className="prose max-w-none whitespace-pre-wrap font-mono text-sm">{viewingNote?.content}</div>
          </div>
          <div className="flex justify-end gap-2 p-4 border-t">
            <Button variant="outline" onClick={() => setViewDialogOpen(false)}>Close</Button>
            {canEdit && (
              <Button onClick={() => { setEditingNote(viewingNote!); setViewDialogOpen(false); setEditDialogOpen(true); }}>
                Edit
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Clinical Note</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this clinical note? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 p-4">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}