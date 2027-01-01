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
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Search, RefreshCw, Download, Pill, Package, MoreHorizontal, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { exportToCSV } from '@/utils/csv';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { format } from 'date-fns';

interface DispensingEvent {
  id: string;
  prescriptionId: string | null;
  patientId: string;
  patientName: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  dispensedBy: string | null;
  dispensedAt: string;
  notes: string | null;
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

export default function DispensingEventsPage() {
  const { hasPermission, user } = useAuth();
  const { logAction } = useAudit();

  const [searchTerm, setSearchTerm] = useState('');
  const [patientFilter, setPatientFilter] = useState('');
  const [medicineFilter, setMedicineFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [patients, setPatients] = useState<Patient[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [events, setEvents] = useState<DispensingEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const canView = hasPermission('pharmacy', 'view');

  const fetchReferenceData = useCallback(async () => {
    try {
      const [patientsRes, medicinesRes] = await Promise.all([
        api.get('/api/patients?limit=200'),
        api.get('/api/pharmacy/medicines'),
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
    } catch (err) {
      console.error('Failed to fetch reference data:', err);
    }
  }, []);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.set('search', searchTerm);
      if (patientFilter) params.set('patientId', patientFilter);
      if (medicineFilter) params.set('medicineId', medicineFilter);
      if (dateFrom) params.set('from', dateFrom);
      if (dateTo) params.set('to', dateTo);
      params.set('limit', '200');

      const res = await api.get(`/api/dispensing-events?${params.toString()}`);
      setEvents(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch dispensing events:', err);
      toast.error('Failed to load dispensing events');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, patientFilter, medicineFilter, dateFrom, dateTo]);

  useEffect(() => {
    fetchReferenceData();
  }, [fetchReferenceData]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleExport = () => {
    exportToCSV(events.map(e => ({
      ...e,
      dispensedAt: format(new Date(e.dispensedAt), 'yyyy-MM-dd HH:mm'),
    })), 'dispensing-events-export');
  };

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">Access Denied</h3>
              <p className="text-sm text-muted-foreground mt-2">
                You don't have permission to view dispensing events.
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
          <h1 className="text-3xl font-bold tracking-tight">Dispensing Events</h1>
          <p className="text-muted-foreground mt-1">
            Pharmacy dispensing audit trail - read-only record of all medication dispensing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExport} disabled={events.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={fetchEvents} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between">
            <span>Dispensing Records ({events.length})</span>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64"
              />
              <Select value={patientFilter} onValueChange={setPatientFilter}>
                <SelectTrigger className="w-48">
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
              <Select value={medicineFilter} onValueChange={setMedicineFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All Medicines" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Medicines</SelectItem>
                  {medicines.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  placeholder="From"
                  className="w-36"
                />
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  placeholder="To"
                  className="w-36"
                />
              </div>
              <Button variant="outline" onClick={fetchEvents} disabled={loading}>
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
          ) : events.length === 0 ? (
            <div className="text-center py-12">
              <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">No dispensing events found</h3>
              <p className="text-sm text-muted-foreground mt-2">
                No dispensing records match the current filters.
              </p>
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-36">Date/Time</TableHead>
                    <TableHead className="w-40">Patient</TableHead>
                    <TableHead className="w-32">Medicine</TableHead>
                    <TableHead className="w-16">Qty</TableHead>
                    <TableHead className="w-32">Prescription</TableHead>
                    <TableHead className="w-32">Dispensed By</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((event) => (
                    <TableRow key={event.id}>
                      <TableCell className="font-mono text-sm">{format(new Date(event.dispensedAt), 'MMM d, HH:mm')}</TableCell>
                      <TableCell className="font-medium">{event.patientName}</TableCell>
                      <TableCell className="font-mono text-sm">{event.medicineName}</TableCell>
                      <TableCell className="font-mono tabular-nums text-center">{event.quantity}</TableCell>
                      <TableCell className="font-mono text-sm text-muted-foreground">{event.prescriptionId || 'N/A'}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{event.dispensedBy || 'System'}</TableCell>
                      <TableCell className="max-w-xs truncate text-sm text-muted-foreground">{event.notes || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}