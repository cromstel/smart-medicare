import React, { useState, useEffect, useCallback } from 'react';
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
import { Plus, Download, MoreHorizontal, Heart, RefreshCw, AlertTriangle, ShieldCheck, Users } from 'lucide-react';
import { toast } from 'sonner';
import { exportToCSV } from '@/utils/csv';
import { format } from 'date-fns';

interface VitalsRecord {
  id: string;
  patientId: string;
  patientName: string;
  recordedAt: string;
  recordedBy: string;
  systolicBp: number;
  diastolicBp: number;
  heartRate: number;
  temperature: number;
  respiratoryRate?: number;
  oxygenSaturation?: number;
  notes?: string;
  status: 'normal' | 'elevated' | 'high' | 'critical';
}

interface Patient {
  id: string;
  name: string;
  patientId: string;
}

interface VitalsSummary {
  latestSystolic: number;
  latestDiastolic: number;
  latestHeartRate: number;
  latestTemperature: number;
  latestOxygenSat?: number;
  bpStatus: string;
  hrStatus: string;
  tempStatus: string;
  lastRecordedAt: string;
}

const StatusBadge = ({ status }: { status: VitalsRecord['status'] }) => {
  const variants: Record<VitalsRecord['status'], string> = {
    normal: 'bg-success/10 text-success border-success/30',
    elevated: 'bg-warning/10 text-warning border-warning/30',
    high: 'bg-destructive/10 text-destructive border-destructive/30',
    critical: 'bg-destructive text-destructive-foreground border-destructive',
  };
  return (
    <Badge variant="outline" className={variants[status] + ' text-xs font-medium'}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
};

const VitalsForm = ({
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
  initialData?: Partial<VitalsRecord> | null;
  loading: boolean;
  patientId: string;
  patients: Patient[];
}) => {
  const [formData, setFormData] = useState({
    patientId: patientId || '',
    recordedAt: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    recordedBy: '',
    systolicBp: '',
    diastolicBp: '',
    heartRate: '',
    temperature: '',
    respiratoryRate: '',
    oxygenSaturation: '',
    notes: '',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        patientId: initialData.patientId || patientId || '',
        recordedAt: initialData.recordedAt ? format(new Date(initialData.recordedAt), "yyyy-MM-dd'T'HH:mm") : format(new Date(), "yyyy-MM-dd'T'HH:mm"),
        recordedBy: initialData.recordedBy || '',
        systolicBp: initialData.systolicBp?.toString() || '',
        diastolicBp: initialData.diastolicBp?.toString() || '',
        heartRate: initialData.heartRate?.toString() || '',
        temperature: initialData.temperature?.toString() || '',
        respiratoryRate: initialData.respiratoryRate?.toString() || '',
        oxygenSaturation: initialData.oxygenSaturation?.toString() || '',
        notes: initialData.notes || '',
      });
    } else {
      setFormData({
        patientId: patientId || '',
        recordedAt: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
        recordedBy: '',
        systolicBp: '',
        diastolicBp: '',
        heartRate: '',
        temperature: '',
        respiratoryRate: '',
        oxygenSaturation: '',
        notes: '',
      });
    }
  }, [initialData, patientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Vitals' : 'Record New Vitals'}</DialogTitle>
          <DialogDescription>
            Enter patient vital signs. Status is calculated automatically from measurements.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <div className="grid gap-4 md:grid-cols-2">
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
            <div className="space-y-2">
              <Label htmlFor="recordedAt">Recorded At *</Label>
              <Input
                id="recordedAt"
                type="datetime-local"
                value={formData.recordedAt}
                onChange={(e) => setFormData(prev => ({ ...prev, recordedAt: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="recordedBy">Recorded By</Label>
              <Input
                id="recordedBy"
                value={formData.recordedBy}
                onChange={(e) => setFormData(prev => ({ ...prev, recordedBy: e.target.value }))}
                placeholder="Auto-filled from session"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="systolicBp">Systolic BP (mmHg) *</Label>
              <Input
                id="systolicBp"
                type="number"
                min="40"
                max="300"
                value={formData.systolicBp}
                onChange={(e) => setFormData(prev => ({ ...prev, systolicBp: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="diastolicBp">Diastolic BP (mmHg) *</Label>
              <Input
                id="diastolicBp"
                type="number"
                min="20"
                max="200"
                value={formData.diastolicBp}
                onChange={(e) => setFormData(prev => ({ ...prev, diastolicBp: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="heartRate">Heart Rate (bpm) *</Label>
              <Input
                id="heartRate"
                type="number"
                min="20"
                max="250"
                value={formData.heartRate}
                onChange={(e) => setFormData(prev => ({ ...prev, heartRate: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="temperature">Temperature (°C) *</Label>
              <Input
                id="temperature"
                type="number"
                step="0.1"
                min="25"
                max="45"
                value={formData.temperature}
                onChange={(e) => setFormData(prev => ({ ...prev, temperature: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="respiratoryRate">Respiratory Rate (breaths/min)</Label>
              <Input
                id="respiratoryRate"
                type="number"
                min="4"
                max="80"
                value={formData.respiratoryRate}
                onChange={(e) => setFormData(prev => ({ ...prev, respiratoryRate: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="oxygenSaturation">Oxygen Saturation (%)</Label>
              <Input
                id="oxygenSaturation"
                type="number"
                step="0.1"
                min="50"
                max="100"
                value={formData.oxygenSaturation}
                onChange={(e) => setFormData(prev => ({ ...prev, oxygenSaturation: e.target.value }))}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Clinical Notes</Label>
            <textarea
              id="notes"
              className="w-full min-h-[80px] p-2 border border-input bg-background rounded-md text-sm font-mono resize-none"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Optional clinical observations..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : initialData ? 'Update Vitals' : 'Record Vitals'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default function VitalsPage() {
  const { hasPermission } = useAuth();
  const { logAction } = useAudit();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState<'list' | 'summary' | 'alerts'>(() => {
    const tab = searchParams.get('tab');
    if (tab === 'summary') return 'summary';
    if (tab === 'alerts') return 'alerts';
    return 'list';
  });
  const [selectedPatientId, setSelectedPatientId] = useState<string | undefined>(
    searchParams.get('patientId') || undefined
  );
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');

  const [patients, setPatients] = useState<Patient[]>([]);
  const [vitals, setVitals] = useState<VitalsRecord[]>([]);
  const [summary, setSummary] = useState<VitalsSummary | null>(null);
  const [alerts, setAlerts] = useState<VitalsRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingVital, setEditingVital] = useState<VitalsRecord | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [vitalToDelete, setVitalToDelete] = useState<string | null>(null);

  const canView = hasPermission('patients:view');
  const canAdd = hasPermission('patients:add');
  const canEdit = hasPermission('patients:edit');
  const canDelete = hasPermission('patients:delete');

  const fetchPatients = useCallback(async () => {
    try {
      const res = await api.get('/api/patients?limit=200');
      setPatients(res.data.data.map((p: any) => ({
        id: p.id,
        name: `${p.first_name} ${p.last_name}`,
        patientId: p.patient_id,
      })));
    } catch (err) {
      console.error('Failed to fetch patients:', err);
    }
  }, []);

  const fetchVitals = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedPatientId) params.set('patientId', selectedPatientId);
      if (searchTerm) params.set('search', searchTerm);
      if (statusFilter) params.set('status', statusFilter);
      params.set('limit', '100');

      const res = await api.get(`/api/vitals?${params.toString()}`);
      setVitals(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch vitals:', err);
      toast.error('Failed to load vitals');
    } finally {
      setLoading(false);
    }
  }, [selectedPatientId, searchTerm, statusFilter]);

  const fetchSummary = useCallback(async () => {
    if (!selectedPatientId) return;
    try {
      const res = await api.get(`/api/vitals/${selectedPatientId}/summary`);
      setSummary(res.data.data);
    } catch (err) {
      console.error('Failed to fetch summary:', err);
    }
  }, [selectedPatientId]);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await api.get('/api/vitals/alerts');
      setAlerts(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch alerts:', err);
    }
  }, []);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  useEffect(() => {
    if (activeTab === 'list') fetchVitals();
    else if (activeTab === 'summary') fetchSummary();
    else if (activeTab === 'alerts') fetchAlerts();
  }, [activeTab, fetchVitals, fetchSummary, fetchAlerts]);

  const handleCreate = async (data: any) => {
    setSubmitting(true);
    try {
      await api.post('/api/vitals', data);
      toast.success('Vitals recorded successfully');
      logAction('CREATE', 'vitals', { recordId: data.patientId, newValue: 'Vitals recorded' });
      setDialogOpen(false);
      if (activeTab === 'list') fetchVitals();
      else if (activeTab === 'summary') fetchSummary();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to record vitals');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (data: any) => {
    setSubmitting(true);
    try {
      await api.put(`/api/vitals/${editingVital?.id}`, data);
      toast.success('Vitals updated successfully');
      logAction('UPDATE', 'vitals', { recordId: editingVital?.id, newValue: 'Vitals updated' });
      setEditDialogOpen(false);
      if (activeTab === 'list') fetchVitals();
      else if (activeTab === 'summary') fetchSummary();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update vitals');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!vitalToDelete) return;
    try {
      await api.delete(`/api/vitals/${vitalToDelete}`);
      toast.success('Vitals deleted successfully');
      logAction('DELETE', 'vitals', { recordId: vitalToDelete, newValue: 'Vitals deleted' });
      setDeleteDialogOpen(false);
      if (activeTab === 'list') fetchVitals();
      else if (activeTab === 'summary') fetchSummary();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete vitals');
    }
  };

  const handleExport = () => {
    exportToCSV('vitals-export', vitals);
  };

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">Access Denied</h3>
              <p className="text-sm text-muted-foreground mt-2">
                You don't have permission to view patient vitals.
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
          <h1 className="text-3xl font-bold tracking-tight">Patient Vitals</h1>
          <p className="text-muted-foreground mt-1">
            Record and monitor patient vital signs with automatic clinical status calculation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExport} disabled={vitals.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          {canAdd && (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Record Vitals
            </Button>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-b pb-2">
        {[
          { id: 'list', label: 'All Vitals', count: vitals.length },
          { id: 'summary', label: 'Patient Summary', count: summary ? 1 : 0 },
          { id: 'alerts', label: 'Critical Alerts', count: alerts.length },
        ].map((tab) => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? 'default' : 'ghost'}
            onClick={() => {
              setActiveTab(tab.id as 'list' | 'summary' | 'alerts');
              setSearchParams(prev => {
                const next = new URLSearchParams(prev);
                next.set('tab', tab.id);
                return next;
              });
            }}
            className="capitalize"
          >
            {tab.label} {tab.count > 0 && <span className="ml-2 px-2 py-0.5 text-xs bg-primary/10 text-primary rounded-full">{tab.count}</span>}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between">
            {activeTab === 'list' && 'Vitals Records'}
            {activeTab === 'summary' && selectedPatientId && 'Patient Vitals Summary'}
            {activeTab === 'alerts' && 'Critical Vitals Alerts'}
            <div className="flex items-center gap-2">
              <Input
                placeholder="Search patient..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSearchParams(prev => {
                    const next = new URLSearchParams(prev);
                    next.set('search', e.target.value);
                    return next;
                  });
                }}
                className="w-64"
              />
              <Select value={statusFilter} onValueChange={(v) => {
                setStatusFilter(v);
                setSearchParams(prev => {
                  const next = new URLSearchParams(prev);
                  if (v) next.set('status', v);
                  else next.delete('status');
                  return next;
                });
              }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Status</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="elevated">Elevated</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
              <Select value={selectedPatientId || ''} onValueChange={(v) => {
                setSelectedPatientId(v || undefined);
                setSearchParams(prev => {
                  const next = new URLSearchParams(prev);
                  if (v) next.set('patientId', v);
                  else next.delete('patientId');
                  return next;
                });
              }}>
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="All Patients" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Patients</SelectItem>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.patientId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => {
                if (activeTab === 'list') fetchVitals();
                else if (activeTab === 'summary') fetchSummary();
                else if (activeTab === 'alerts') fetchAlerts();
              }} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activeTab === 'list' && (
            <div className="space-y-4">
              {loading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : vitals.length === 0 ? (
                <div className="text-center py-12">
                  <Heart className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold">No vitals records found</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    {canAdd ? 'Record the first vitals entry to get started.' : 'No vitals data available.'}
                  </p>
                  {canAdd && (
                    <Button onClick={() => setDialogOpen(true)} className="mt-4">
                      <Plus className="mr-2 h-4 w-4" />
                      Record Vitals
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <div className="rounded-md border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-40">Patient</TableHead>
                          <TableHead className="w-36">Recorded</TableHead>
                          <TableHead className="w-24">BP</TableHead>
                          <TableHead className="w-20">HR</TableHead>
                          <TableHead className="w-20">Temp</TableHead>
                          <TableHead className="w-20">RR</TableHead>
                          <TableHead className="w-20">SpO₂</TableHead>
                          <TableHead className="w-28">Status</TableHead>
                          <TableHead className="w-32">Recorded By</TableHead>
                          <TableHead className="w-32">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {vitals.map((vital) => (
                          <TableRow key={vital.id}>
                            <TableCell className="font-medium">{vital.patientName}</TableCell>
                            <TableCell className="font-mono text-sm">{format(new Date(vital.recordedAt), 'MMM d, yyyy HH:mm')}</TableCell>
                            <TableCell className="font-mono tabular-nums">{vital.systolicBp}/{vital.diastolicBp}</TableCell>
                            <TableCell className="font-mono tabular-nums">{vital.heartRate}</TableCell>
                            <TableCell className="font-mono tabular-nums">{vital.temperature.toFixed(1)}°C</TableCell>
                            <TableCell className="font-mono tabular-nums">{vital.respiratoryRate || '-'}</TableCell>
                            <TableCell className="font-mono tabular-nums">{vital.oxygenSaturation ? `${vital.oxygenSaturation}%` : '-'}</TableCell>
                            <TableCell><StatusBadge status={vital.status} /></TableCell>
                            <TableCell className="text-sm text-muted-foreground">{vital.recordedBy}</TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  {canEdit && (
                                    <DropdownMenuItem onClick={() => {
                                      setEditingVital(vital);
                                      setEditDialogOpen(true);
                                    }}>
                                      Edit
                                    </DropdownMenuItem>
                                  )}
                                  {canDelete && (
                                    <DropdownMenuItem onClick={() => {
                                      setVitalToDelete(vital.id);
                                      setDeleteDialogOpen(true);
                                    }} className="text-destructive focus:text-destructive">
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
                </>
              )}
            </div>
          )}

          {activeTab === 'summary' && (
            <div className="space-y-4">
              {loading ? (
                <div className="space-y-4">
                  {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full" />
                  ))}
                </div>
              ) : !summary ? (
                <div className="text-center py-12">
                  <Heart className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold">No summary available</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    Select a patient to view their latest vitals summary.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Blood Pressure</p>
                        <p className="text-3xl font-bold font-mono tabular-nums">{summary.latestSystolic}/{summary.latestDiastolic}</p>
                        <Badge variant="outline" className="mt-2">{summary.bpStatus}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Heart Rate</p>
                        <p className="text-3xl font-bold font-mono tabular-nums">{summary.latestHeartRate} bpm</p>
                        <Badge variant="outline" className="mt-2">{summary.hrStatus}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Temperature</p>
                        <p className="text-3xl font-bold font-mono tabular-nums">{summary.latestTemperature.toFixed(1)}°C</p>
                        <Badge variant="outline" className="mt-2">{summary.tempStatus}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">O₂ Saturation</p>
                        <p className="text-3xl font-bold font-mono tabular-nums">{summary.latestOxygenSat ? `${summary.latestOxygenSat}%` : 'N/A'}</p>
                        <p className="text-xs text-muted-foreground mt-2">Last: {format(new Date(summary.lastRecordedAt), 'MMM d, HH:mm')}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          )}

          {activeTab === 'alerts' && (
            <div className="space-y-4">
              {loading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full" />
                  ))}
                </div>
              ) : (
                <>
                  {vitals.filter(v => v.status === 'critical' || v.status === 'high').length === 0 ? (
                    <div className="text-center py-12">
                      <ShieldCheck className="mx-auto h-12 w-12 text-success mb-4" />
                      <h3 className="text-lg font-semibold">No critical alerts</h3>
                      <p className="text-sm text-muted-foreground mt-2">All patient vitals are within normal ranges.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {vitals.filter(v => v.status === 'critical' || v.status === 'high').map((vital) => (
                        <Card key={vital.id} className="border-destructive/30">
                          <CardContent className="pt-4 pb-4">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                              <div className="flex items-center gap-4">
                                <div className="p-3 rounded-lg bg-destructive/10">
                                  <AlertTriangle className="h-6 w-6 text-destructive" />
                                </div>
                                <div>
                                  <p className="font-semibold">{vital.patientName}</p>
                                  <p className="text-sm text-muted-foreground">
                                    BP: {vital.systolicBp}/{vital.diastolicBp} • HR: {vital.heartRate} • Temp: {vital.temperature.toFixed(1)}°C
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Status: <span className="font-medium capitalize">{vital.status}</span>
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant={vital.status === 'critical' ? 'destructive' : 'outline'} className={vital.status === 'critical' ? '' : 'border-destructive text-destructive'}>
                                  {vital.status.toUpperCase()}
                                </Badge>
                                <span className="text-sm text-muted-foreground">{format(new Date(vital.recordedAt), 'MMM d, HH:mm')}</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <VitalsForm
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleCreate}
        patientId={selectedPatientId || ''}
        patients={patients}
        loading={submitting}
      />

      <VitalsForm
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSubmit={handleUpdate}
        initialData={editingVital}
        patientId={selectedPatientId || ''}
        patients={patients}
        loading={submitting}
      />

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Vitals Record</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this vitals record? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 p-4">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}