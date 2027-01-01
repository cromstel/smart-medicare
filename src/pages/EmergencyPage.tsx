import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Search, RefreshCw, AlertTriangle, Bed, UserPlus, Stethoscope, X, Heart, Activity, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { format } from 'date-fns';

interface Admission {
  id: string;
  patientId: string;
  patientName: string;
  triageLevel: 'RED' | 'AMBER' | 'GREEN' | 'YELLOW';
  condition: string;
  bedId: string | null;
  systolicBp: number | null;
  diastolicBp: number | null;
  heartRate: number | null;
  spo2: number | null;
  status: 'admitted' | 'discharged' | 'deceased';
  admittedAt: string;
  dischargedAt: string | null;
}

interface Bed {
  id: string;
  label: string;
  status: 'occupied' | 'available' | 'cleaning';
  patientId: string | null;
  triageLevel: string | null;
}

interface Patient {
  id: string;
  name: string;
  patientId: string;
}

const TriageBadge = ({ level }: { level: Admission['triageLevel'] }) => {
  const variants: Record<Admission['triageLevel'], string> = {
    RED: 'bg-destructive text-destructive-foreground border-destructive',
    AMBER: 'bg-warning text-warning-foreground border-warning',
    YELLOW: 'bg-warning/10 text-warning border-warning/30',
    GREEN: 'bg-success/10 text-success border-success/30',
  };
  return (
    <Badge variant="outline" className={variants[level] + ' text-xs font-medium'}>
      {level}
    </Badge>
  );
};

const BedStatusBadge = ({ status }: { status: Bed['status'] }) => {
  const variants: Record<Bed['status'], string> = {
    occupied: 'bg-destructive/10 text-destructive border-destructive/30',
    available: 'bg-success/10 text-success border-success/30',
    cleaning: 'bg-warning/10 text-warning border-warning/30',
  };
  return (
    <Badge variant="outline" className={variants[status] + ' text-xs font-medium'}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
};

const AdmitDialog = ({
  open,
  onOpenChange,
  onSubmit,
  loading,
  patients,
  beds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => Promise<void>;
  loading: boolean;
  patients: Patient[];
  beds: Bed[];
}) => {
  const [formData, setFormData] = useState({
    patientId: '',
    triageLevel: 'AMBER' as Admission['triageLevel'],
    condition: '',
    systolicBp: '',
    diastolicBp: '',
    heartRate: '',
    spo2: '',
    bedId: '',
  });

  useEffect(() => {
    setFormData({
      patientId: '',
      triageLevel: 'AMBER',
      condition: '',
      systolicBp: '',
      diastolicBp: '',
      heartRate: '',
      spo2: '',
      bedId: '',
    });
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  const availableBeds = beds.filter(b => b.status === 'available');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Admit Patient to ER</DialogTitle>
          <DialogDescription>
            Enter patient details and triage level. Bed assignment is optional.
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

          <div className="space-y-2">
            <Label htmlFor="triageLevel">Triage Level *</Label>
            <Select value={formData.triageLevel} onValueChange={(v) => setFormData(prev => ({ ...prev, triageLevel: v as Admission['triageLevel'] }))} required>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="RED">RED - Immediate (Resuscitation)</SelectItem>
                <SelectItem value="AMBER">AMBER - Very Urgent</SelectItem>
                <SelectItem value="YELLOW">YELLOW - Urgent</SelectItem>
                <SelectItem value="GREEN">GREEN - Standard</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="condition">Presenting Condition</Label>
            <Input
              id="condition"
              value={formData.condition}
              onChange={(e) => setFormData(prev => ({ ...prev, condition: e.target.value }))}
              placeholder="e.g., Chest pain, Shortness of breath..."
              maxLength={255}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="systolicBp">Systolic BP (mmHg)</Label>
              <Input id="systolicBp" type="number" min="40" max="300" value={formData.systolicBp} onChange={(e) => setFormData(prev => ({ ...prev, systolicBp: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="diastolicBp">Diastolic BP (mmHg)</Label>
              <Input id="diastolicBp" type="number" min="20" max="200" value={formData.diastolicBp} onChange={(e) => setFormData(prev => ({ ...prev, diastolicBp: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="heartRate">Heart Rate (bpm)</Label>
              <Input id="heartRate" type="number" min="20" max="250" value={formData.heartRate} onChange={(e) => setFormData(prev => ({ ...prev, heartRate: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="spo2">SpO₂ (%)</Label>
              <Input id="spo2" type="number" step="0.1" min="50" max="100" value={formData.spo2} onChange={(e) => setFormData(prev => ({ ...prev, spo2: e.target.value }))} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bedId">Assign Bed (Optional)</Label>
            <Select value={formData.bedId} onValueChange={(v) => setFormData(prev => ({ ...prev, bedId: v }))}>
              <SelectTrigger>
                <SelectValue placeholder="Auto-assign or select..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Auto-assign available bed</SelectItem>
                {availableBeds.map((bed) => (
                  <SelectItem key={bed.id} value={bed.id}>
                    {bed.label} (Bay {bed.id})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Admitting...' : 'Admit Patient'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const BedDialog = ({
  open,
  onOpenChange,
  onSubmit,
  loading,
  bed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => Promise<void>;
  loading: boolean;
  bed: Bed | null;
}) => {
  const [formData, setFormData] = useState({
    status: bed?.status || 'available',
    patientId: bed?.patientId || '',
    triage: bed?.triageLevel || '',
  });

  useEffect(() => {
    if (bed) {
      setFormData({
        status: bed.status,
        patientId: bed.patientId || '',
        triage: bed.triageLevel || '',
      });
    }
  }, [bed]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Update Bay {bed?.id}</DialogTitle>
          <DialogDescription>Change bay status, patient assignment, or triage level.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <div className="space-y-2">
            <Label htmlFor="status">Status *</Label>
            <Select value={formData.status} onValueChange={(v) => setFormData(prev => ({ ...prev, status: v as Bed['status'] }))} required>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="occupied">Occupied</SelectItem>
                <SelectItem value="cleaning">Cleaning</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="patientId">Patient (if occupied)</Label>
            <Input
              id="patientId"
              value={formData.patientId}
              onChange={(e) => setFormData(prev => ({ ...prev, patientId: e.target.value }))}
              placeholder="Patient ID"
              disabled={formData.status !== 'occupied'}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="triage">Triage Level (if occupied)</Label>
            <Select value={formData.triage} onValueChange={(v) => setFormData(prev => ({ ...prev, triage: v }))} disabled={formData.status !== 'occupied'}>
              <SelectTrigger>
                <SelectValue placeholder="Select triage" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="RED">RED - Immediate</SelectItem>
                <SelectItem value="AMBER">AMBER - Very Urgent</SelectItem>
                <SelectItem value="YELLOW">YELLOW - Urgent</SelectItem>
                <SelectItem value="GREEN">GREEN - Standard</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update Bay'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default function EmergencyPage() {
  const { hasPermission, user } = useAuth();
  const { logAction } = useAudit();

  const [activeTab, setActiveTab] = useState<'triage' | 'beds'>('triage');
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [admitOpen, setAdmitOpen] = useState(false);
  const [bedEditOpen, setBedEditOpen] = useState(false);
  const [editingBed, setEditingBed] = useState<Bed | null>(null);
  const [codeBlueOpen, setCodeBlueOpen] = useState(false);
  const [codeBlueData, setCodeBlueData] = useState({ patientId: '', note: '' });

  const canView = hasPermission('emergency', 'view');
  const canAdd = hasPermission('emergency', 'add');
  const canEdit = hasPermission('emergency', 'edit');
  const canDelete = hasPermission('emergency', 'delete');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [admissionsRes, bedsRes, patientsRes] = await Promise.all([
        api.get('/api/emergency/triage-board'),
        api.get('/api/emergency/beds'),
        api.get('/api/patients?limit=200'),
      ]);
      setAdmissions(admissionsRes.data.data?.admissions || []);
      setBeds(bedsRes.data.data || []);
      setPatients(patientsRes.data.data.map((p: any) => ({
        id: p.id,
        name: `${p.first_name} ${p.last_name}`,
        patientId: p.patient_id,
      })));
    } catch (err) {
      console.error('Failed to fetch ER data:', err);
      toast.error('Failed to load emergency data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleAdmit = async (data: any) => {
    setSubmitting(true);
    try {
      await api.post('/api/emergency/admissions', data);
      toast.success('Patient admitted successfully');
      logAction('CREATE', 'emergency', data.patientId, 'Patient admitted to ER');
      setAdmitOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to admit patient');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBedUpdate = async (data: any) => {
    if (!editingBed) return;
    setSubmitting(true);
    try {
      await api.patch(`/api/emergency/beds/${editingBed.id}`, data);
      toast.success('Bay updated successfully');
      logAction('UPDATE', 'emergency', editingBed.id, 'ER bay updated');
      setBedEditOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update bay');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDischarge = async (admissionId: string) => {
    if (!confirm('Discharge this patient? The bay will be set to cleaning.')) return;
    try {
      await api.post(`/api/emergency/admissions/${admissionId}/discharge`);
      toast.success('Patient discharged');
      logAction('UPDATE', 'emergency', admissionId, 'Patient discharged from ER');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to discharge patient');
    }
  };

  const handleCodeBlue = async () => {
    if (!codeBlueData.patientId) return;
    setSubmitting(true);
    try {
      await api.post('/api/emergency/code-blue', codeBlueData);
      toast.success('Code Blue broadcast sent');
      logAction('DELETE', 'emergency', codeBlueData.patientId, 'Code Blue broadcast');
      setCodeBlueOpen(false);
      setCodeBlueData({ patientId: '', note: '' });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to broadcast Code Blue');
    } finally {
      setSubmitting(false);
    }
  };

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <Activity className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">Access Denied</h3>
              <p className="text-sm text-muted-foreground mt-2">
                You don't have permission to access the Emergency module.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeAdmissions = admissions.filter(a => a.status === 'admitted');
  const redCount = activeAdmissions.filter(a => a.triageLevel === 'RED').length;
  const amberCount = activeAdmissions.filter(a => a.triageLevel === 'AMBER').length;
  const yellowCount = activeAdmissions.filter(a => a.triageLevel === 'YELLOW').length;
  const greenCount = activeAdmissions.filter(a => a.triageLevel === 'GREEN').length;

  const occupiedBeds = beds.filter(b => b.status === 'occupied').length;
  const availableBeds = beds.filter(b => b.status === 'available').length;
  const cleaningBeds = beds.filter(b => b.status === 'cleaning').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Emergency Department</h1>
          <p className="text-muted-foreground mt-1">
            Triage board and bay management for emergency care.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canAdd && (
            <Button onClick={() => setAdmitOpen(true)}>
              <UserPlus className="mr-2 h-4 w-4" />
              Admit Patient
            </Button>
          )}
          {canDelete && (
            <Button variant="destructive" onClick={() => setCodeBlueOpen(true)}>
              <Zap className="mr-2 h-4 w-4" />
              Code Blue
            </Button>
          )}
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">RED (Immediate)</p>
                <p className="text-3xl font-bold text-destructive">{redCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-warning/10">
                <AlertTriangle className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">AMBER (Very Urgent)</p>
                <p className="text-3xl font-bold text-warning">{amberCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-warning/10">
                <AlertTriangle className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">YELLOW (Urgent)</p>
                <p className="text-3xl font-bold text-warning">{yellowCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-success/10">
                <Heart className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">GREEN (Standard)</p>
                <p className="text-3xl font-bold text-success">{greenCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="triage" onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="triage">Triage Board ({activeAdmissions.length})</TabsTrigger>
          <TabsTrigger value="beds">Bay Management ({beds.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="triage">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Active Admissions</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : activeAdmissions.length === 0 ? (
                <div className="text-center py-12">
                  <Activity className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold">No active admissions</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    {canAdd ? 'Admit the first patient to get started.' : 'No patients currently in ER.'}
                  </p>
                  {canAdd && (
                    <Button onClick={() => setAdmitOpen(true)} className="mt-4">
                      <UserPlus className="mr-2 h-4 w-4" />
                      Admit Patient
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {activeAdmissions.map((admission) => (
                    <Card key={admission.id} className="border-l-4 border-l-destructive/50">
                      <CardContent className="pt-4 pb-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <TriageBadge level={admission.triageLevel} />
                            <div>
                              <p className="font-semibold">{admission.patientName}</p>
                              <p className="text-sm text-muted-foreground">{admission.condition || 'No condition recorded'}</p>
                              <p className="text-xs text-muted-foreground">
                                Admitted: {format(new Date(admission.admittedAt), 'MMM d, HH:mm')}
                                {admission.bedId && ` • Bay ${admission.bedId}`}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 text-sm text-muted-foreground font-mono tabular-nums">
                              {admission.systolicBp && admission.diastolicBp && (
                                <span>{admission.systolicBp}/{admission.diastolicBp}</span>
                              )}
                              {admission.heartRate && <span>HR: {admission.heartRate}</span>}
                              {admission.spo2 && <span>SpO₂: {admission.spo2}%</span>}
                            </div>
                            <div className="flex gap-2">
                              {canEdit && (
                                <Button variant="ghost" size="sm" onClick={() => {}}>
                                  Vitals
                                </Button>
                              )}
                              {canEdit && (
                                <Button variant="ghost" size="sm" onClick={() => handleDischarge(admission.id)}>
                                  Discharge
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="beds">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between">
                ER Bays
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded-full bg-success" />
                    {availableBeds} Available
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded-full bg-destructive" />
                    {occupiedBeds} Occupied
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded-full bg-warning" />
                    {cleaningBeds} Cleaning
                  </span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(6)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full" />
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {beds.map((bed) => (
                    <Card key={bed.id} className={bed.status === 'occupied' ? 'border-l-4 border-l-destructive' : bed.status === 'cleaning' ? 'border-l-4 border-l-warning' : ''}>
                      <CardContent className="pt-4 pb-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Bed className="h-5 w-5 text-muted-foreground" />
                            <span className="font-semibold">Bay {bed.id}</span>
                            <BedStatusBadge status={bed.status} />
                          </div>
                        </div>
                        {bed.status === 'occupied' && bed.patientId && (
                          <div className="space-y-1 mb-3">
                            <p className="text-sm text-muted-foreground">Patient: {bed.patientId}</p>
                            {bed.triageLevel && (
                              <TriageBadge level={bed.triageLevel as Admission['triageLevel']} />
                            )}
                          </div>
                        )}
                        <div className="flex gap-2">
                          {canEdit && (
                            <Button variant="outline" size="sm" className="flex-1" onClick={() => {
                              setEditingBed(bed);
                              setBedEditOpen(true);
                            }}>
                              Update
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AdmitDialog
        open={admitOpen}
        onOpenChange={setAdmitOpen}
        onSubmit={handleAdmit}
        loading={submitting}
        patients={patients}
        beds={beds}
      />

      <BedDialog
        open={bedEditOpen}
        onOpenChange={setBedEditOpen}
        onSubmit={handleBedUpdate}
        loading={submitting}
        bed={editingBed}
      />

      <Dialog open={codeBlueOpen} onOpenChange={setCodeBlueOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Code Blue Broadcast
            </DialogTitle>
            <DialogDescription>
              This will send an emergency Code Blue alert. Use only for cardiac/respiratory arrest.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 p-4">
            <div className="space-y-2">
              <Label htmlFor="patientId">Patient ID (Optional)</Label>
              <Input
                id="patientId"
                value={codeBlueData.patientId}
                onChange={(e) => setCodeBlueData(prev => ({ ...prev, patientId: e.target.value }))}
                placeholder="Patient ID if known"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Note</Label>
              <Input
                id="note"
                value={codeBlueData.note}
                onChange={(e) => setCodeBlueData(prev => ({ ...prev, note: e.target.value }))}
                placeholder="Location, additional details..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setCodeBlueOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleCodeBlue} disabled={submitting}>
                {submitting ? 'Broadcasting...' : 'Broadcast Code Blue'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}