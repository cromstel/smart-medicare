import React, { useState, useEffect, useCallback } from 'react';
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
import { Plus, Search, RefreshCw, Pill, CheckCircle, Clock, AlertTriangle, X, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { format } from 'date-fns';

interface MedicationAdministration {
  id: string;
  patientId: string;
  patientName: string;
  medicineId: string;
  medicineName: string;
  dosage: string;
  quantity: number | null;
  scheduledTime: string;
  status: 'pending' | 'administered' | 'overdue' | 'missed';
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  criticalNotes: string | null;
  administeredAt: string | null;
  administeredBy: string | null;
  createdAt: string;
}

interface Patient {
  id: string;
  name: string;
  patientId: string;
}

interface Medicine {
  id: string;
  name: string;
}

interface Staff {
  id: string;
  name: string;
}

const StatusBadge = ({ status }: { status: MedicationAdministration['status'] }) => {
  const variants: Record<MedicationAdministration['status'], string> = {
    pending: 'bg-warning/10 text-warning border-warning/30',
    administered: 'bg-success/10 text-success border-success/30',
    overdue: 'bg-destructive/10 text-destructive border-destructive/30',
    missed: 'bg-destructive text-destructive-foreground border-destructive',
  };
  return (
    <Badge variant="outline" className={variants[status] + ' text-xs font-medium'}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
};

const AdminForm = ({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  loading,
  patients,
  medicines,
  staff,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => Promise<void>;
  initialData?: Partial<MedicationAdministration> | null;
  loading: boolean;
  patients: Patient[];
  medicines: Medicine[];
  staff: Staff[];
}) => {
  const [formData, setFormData] = useState({
    patientId: '',
    medicineId: '',
    dosage: '',
    scheduledTime: format(new Date(Date.now() + 3600000), "yyyy-MM-dd'T'HH:mm"),
    assignedStaffId: '',
    criticalNotes: '',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        patientId: initialData.patientId || '',
        medicineId: initialData.medicineId || '',
        dosage: initialData.dosage || '',
        scheduledTime: initialData.scheduledTime ? format(new Date(initialData.scheduledTime), "yyyy-MM-dd'T'HH:mm") : format(new Date(Date.now() + 3600000), "yyyy-MM-dd'T'HH:mm"),
        assignedStaffId: initialData.assignedStaffId || '',
        criticalNotes: initialData.criticalNotes || '',
      });
    } else {
      setFormData({
        patientId: '',
        medicineId: '',
        dosage: '',
        scheduledTime: format(new Date(Date.now() + 3600000), "yyyy-MM-dd'T'HH:mm"),
        assignedStaffId: '',
        criticalNotes: '',
      });
    }
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Medication Order' : 'Create Medication Order'}</DialogTitle>
          <DialogDescription>
            Schedule a medication administration for a patient.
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
            <Label htmlFor="medicineId">Medicine *</Label>
            <Select value={formData.medicineId} onValueChange={(v) => setFormData(prev => ({ ...prev, medicineId: v }))} required>
              <SelectTrigger>
                <SelectValue placeholder="Select medicine" />
              </SelectTrigger>
              <SelectContent>
                {medicines.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dosage">Dosage *</Label>
            <Input
              id="dosage"
              value={formData.dosage}
              onChange={(e) => setFormData(prev => ({ ...prev, dosage: e.target.value }))}
              placeholder="e.g., 500mg PO q6h"
              required
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="scheduledTime">Scheduled Time *</Label>
            <Input
              id="scheduledTime"
              type="datetime-local"
              value={formData.scheduledTime}
              onChange={(e) => setFormData(prev => ({ ...prev, scheduledTime: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="assignedStaffId">Assigned Staff (Optional)</Label>
            <Select value={formData.assignedStaffId} onValueChange={(v) => setFormData(prev => ({ ...prev, assignedStaffId: v }))}>
              <SelectTrigger>
                <SelectValue placeholder="Auto-assign or select..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Auto-assign</SelectItem>
                {staff.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="criticalNotes">Critical Notes</Label>
            <textarea
              id="criticalNotes"
              value={formData.criticalNotes}
              onChange={(e) => setFormData(prev => ({ ...prev, criticalNotes: e.target.value }))}
              className="w-full min-h-[80px] p-2 border border-input bg-background rounded-md text-sm font-mono resize-none"
              placeholder="Critical administration notes..."
              maxLength={2000}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : initialData ? 'Update Order' : 'Create Order'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const SignOffDialog = ({
  open,
  onOpenChange,
  onSubmit,
  loading,
  administration,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => Promise<void>;
  loading: boolean;
  administration: MedicationAdministration | null;
}) => {
  const [formData, setFormData] = useState({
    quantity: '',
    administeredBy: '',
  });

  useEffect(() => {
    if (administration) {
      setFormData({
        quantity: administration.quantity?.toString() || '',
        administeredBy: '',
      });
    }
  }, [administration]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Sign Off Administration</DialogTitle>
          <DialogDescription>
            Record the administered quantity and confirm administration.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <div className="space-y-2">
            <Label htmlFor="medicineName">Medicine</Label>
            <Input value={administration?.medicineName || ''} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dosage">Dosage</Label>
            <Input value={administration?.dosage || ''} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scheduledTime">Scheduled</Label>
            <Input value={administration?.scheduledTime ? format(new Date(administration.scheduledTime), 'MMM d, yyyy HH:mm') : ''} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity Administered *</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={formData.quantity}
              onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Signing Off...' : 'Sign Off'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default function MedicationAdministrationPage() {
  const { hasPermission, user } = useAuth();
  const { logAction } = useAudit();

  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'overdue' | 'today'>('today');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [staffFilter, setStaffFilter] = useState('');

  const [patients, setPatients] = useState<Patient[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [administrations, setAdministrations] = useState<MedicationAdministration[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<MedicationAdministration | null>(null);
  const [signOffOpen, setSignOffOpen] = useState(false);
  const [signOffAdmin, setSignOffAdmin] = useState<MedicationAdministration | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState<string | null>(null);

  const canView = hasPermission('pharmacy', 'view');
  const canAdd = hasPermission('pharmacy', 'add');
  const canEdit = hasPermission('pharmacy', 'edit');
  const canDelete = hasPermission('pharmacy', 'delete');

  const fetchReferenceData = useCallback(async () => {
    try {
      const [patientsRes, medicinesRes, staffRes] = await Promise.all([
        api.get('/api/patients?limit=200'),
        api.get('/api/pharmacy/medicines'),
        api.get('/api/staff?limit=100'),
      ]);
      setPatients(patientsRes.data.data.map((p: any) => ({
        id: p.id,
        name: `${p.first_name} ${p.last_name}`,
        patientId: p.patient_id,
      })));
      setMedicines(medicinesRes.data.data.map((m: any) => ({
        id: m.id || m.medicine_id,
        name: m.name || m.medicine_name,
      })));
      setStaff(staffRes.data.data.map((s: any) => ({
        id: s.id,
        name: `${s.first_name} ${s.last_name}`,
      })));
    } catch (err) {
      console.error('Failed to fetch reference data:', err);
    }
  }, []);

  const fetchAdministrations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (dateFilter) params.set('date', dateFilter);
      if (staffFilter) params.set('assignedStaffId', staffFilter);
      params.set('limit', '200');

      const res = await api.get(`/api/medication-administrations?${params.toString()}`);
      setAdministrations(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch administrations:', err);
      toast.error('Failed to load medication orders');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, dateFilter, staffFilter]);

  useEffect(() => {
    fetchReferenceData();
  }, [fetchReferenceData]);

  useEffect(() => {
    fetchAdministrations();
  }, [fetchAdministrations]);

  const handleCreate = async (data: any) => {
    setSubmitting(true);
    try {
      await api.post('/api/medication-administrations', data);
      toast.success('Medication order created successfully');
      logAction('CREATE', 'medication_administrations', data.patientId, 'Medication order created');
      setDialogOpen(false);
      fetchAdministrations();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create medication order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (data: any) => {
    setSubmitting(true);
    try {
      await api.patch(`/api/medication-administrations/${editingAdmin?.id}`, data);
      toast.success('Medication order updated successfully');
      logAction('UPDATE', 'medication_administrations', editingAdmin?.id, 'Medication order updated');
      setEditDialogOpen(false);
      fetchAdministrations();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update medication order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOff = async (data: any) => {
    if (!signOffAdmin) return;
    setSubmitting(true);
    try {
      await api.patch(`/api/medication-administrations/${signOffAdmin.id}/sign-off`, data);
      toast.success('Medication administered and signed off');
      logAction('UPDATE', 'medication_administrations', signOffAdmin.id, 'Medication signed off');
      setSignOffOpen(false);
      fetchAdministrations();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to sign off medication');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!adminToDelete) return;
    try {
      await api.delete(`/api/medication-administrations/${adminToDelete}`);
      toast.success('Medication order deleted');
      logAction('DELETE', 'medication_administrations', adminToDelete, 'Medication order deleted');
      setDeleteDialogOpen(false);
      fetchAdministrations();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete medication order');
    }
  };

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <Pill className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">Access Denied</h3>
              <p className="text-sm text-muted-foreground mt-2">
                You don't have permission to access Medication Administration.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const pendingCount = administrations.filter(a => a.status === 'pending').length;
  const administeredCount = administrations.filter(a => a.status === 'administered').length;
  const overdueCount = administrations.filter(a => a.status === 'overdue').length;
  const missedCount = administrations.filter(a => a.status === 'missed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Medication Administration (MAR)</h1>
          <p className="text-muted-foreground mt-1">
            Nursing medication administration record and sign-off workflow.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canAdd && (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New Order
            </Button>
          )}
          <Button variant="outline" onClick={fetchAdministrations} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-warning/10">
                <Clock className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-3xl font-bold text-warning">{pendingCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-success/10">
                <CheckCircle className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Administered</p>
                <p className="text-3xl font-bold text-success">{administeredCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Overdue</p>
                <p className="text-3xl font-bold text-destructive">{overdueCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-destructive/10">
                <X className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Missed</p>
                <p className="text-3xl font-bold text-destructive">{missedCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">All ({administrations.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({pendingCount})</TabsTrigger>
          <TabsTrigger value="overdue">Overdue ({overdueCount})</TabsTrigger>
          <TabsTrigger value="today">Today</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between">
                Medication Orders
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Search..."
                    value={''}
                    onChange={(e) => {}}
                    className="w-64"
                  />
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-36">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Status</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="administered">Administered</SelectItem>
                      <SelectItem value="overdue">Overdue</SelectItem>
                      <SelectItem value="missed">Missed</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="w-40"
                  />
                  <Button variant="outline" onClick={fetchAdministrations} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : administrations.length === 0 ? (
                <div className="text-center py-12">
                  <Pill className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold">No medication orders</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    {canAdd ? 'Create the first medication order to get started.' : 'No medication orders found.'}
                  </p>
                  {canAdd && (
                    <Button onClick={() => setDialogOpen(true)} className="mt-4">
                      <Plus className="mr-2 h-4 w-4" />
                      New Order
                    </Button>
                  )}
                </div>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-40">Patient</TableHead>
                        <TableHead className="w-32">Medicine</TableHead>
                        <TableHead className="w-24">Dosage</TableHead>
                        <TableHead className="w-32">Scheduled</TableHead>
                        <TableHead className="w-20">Status</TableHead>
                        <TableHead className="w-32">Assigned To</TableHead>
                        <TableHead className="w-32">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {administrations.map((admin) => (
                        <TableRow key={admin.id}>
                          <TableCell className="font-medium">{admin.patientName}</TableCell>
                          <TableCell className="font-mono text-sm">{admin.medicineName}</TableCell>
                          <TableCell className="font-mono text-sm">{admin.dosage}</TableCell>
                          <TableCell className="font-mono text-sm">{format(new Date(admin.scheduledTime), 'MMM d, HH:mm')}</TableCell>
                          <TableCell><StatusBadge status={admin.status} /></TableCell>
                          <TableCell className="text-sm text-muted-foreground">{admin.assignedStaffName || 'Unassigned'}</TableCell>
                          <TableCell>
                            {admin.status === 'pending' && canEdit && (
                              <Button variant="ghost" size="sm" onClick={() => {
                                setSignOffAdmin(admin);
                                setSignOffOpen(true);
                              }}>
                                <CheckCircle className="mr-2 h-3 w-3" />
                                Sign Off
                              </Button>
                            )}
                            {canEdit && admin.status !== 'administered' && (
                              <Button variant="ghost" size="sm" onClick={() => {
                                setEditingAdmin(admin);
                                setEditDialogOpen(true);
                              }}>
                                Edit
                              </Button>
                            )}
                            {canDelete && (
                              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => {
                                setAdminToDelete(admin.id);
                                setDeleteDialogOpen(true);
                              }}>
                                <X className="mr-2 h-3 w-3" />
                                Delete
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pending">
          <div className="text-center py-12">
            <Clock className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">Pending view - use All tab with filter</h3>
          </div>
        </TabsContent>
        <TabsContent value="overdue">
          <div className="text-center py-12">
            <AlertTriangle className="mx-auto h-12 w-12 text-destructive mb-4" />
            <h3 className="text-lg font-semibold">Overdue view - use All tab with filter</h3>
          </div>
        </TabsContent>
        <TabsContent value="today">
          <div className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">Today view - use All tab with date filter</h3>
          </div>
        </TabsContent>
      </Tabs>

      <AdminForm
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleCreate}
        loading={submitting}
        patients={patients}
        medicines={medicines}
        staff={staff}
      />

      <AdminForm
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSubmit={handleUpdate}
        initialData={editingAdmin}
        loading={submitting}
        patients={patients}
        medicines={medicines}
        staff={staff}
      />

      <SignOffDialog
        open={signOffOpen}
        onOpenChange={setSignOffOpen}
        onSubmit={handleSignOff}
        loading={submitting}
        administration={signOffAdmin}
      />

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Medication Order</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this medication order? This action cannot be undone.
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