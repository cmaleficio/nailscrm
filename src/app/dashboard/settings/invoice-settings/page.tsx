import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useNavigate } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent, CardFooter, Switch, Button, Text } from '@/components/ui/card';
import { useInvoiceStats } from '@/lib/invoice-stats';
import { useToast } from '@/hooks/use-toast';
import { getInvoiceSettings } from '@/lib/invoice-settings';

export default function InvoiceSettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [invoiceStats, setInvoiceStats] = useState({
    totalGenerated: 0,
    pendingAmount: 0,
    paidAmount: 0
  });
  const toast = useToast();
  
  useEffect(() => {
    loadSettings();
    loadStats();
  }, []);
  
  const loadSettings = async () => {
    try {
      const response = await fetch('/api/invoice-settings');
      const data = await response.json();
      setEnabled(data.enabled);
    } catch (error) {
      console.error('Error fetching invoice settings:', error);
      toast.error('Error al cargar configuración de facturación');
    } finally {
      setLoading(false);
    }
  };
  
  const loadStats = async () => {
    try {
      const response = await fetch('/api/invoice-stats');
      const data = await response.json();
      setInvoiceStats(data);
    } catch (error) {
      console.error('Error fetching invoice stats:', error);
    }
  };
  
  const handleToggle = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/invoice-settings/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !enabled })
      });
      
      if (response.ok) {
        const data = await response.json();
        setEnabled(data.enabled);
        toast.success(`Facturación ${data.enabled ? 'habilitada' : 'deshabilitada'}`);
      } else {
        throw new Error('Error al cambiar configuración');
      }
    } catch (error) {
      toast.error('Error al cambiar configuración de facturación');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="space-y-6">
      {/* Main Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Configuración de Facturación</h1>
        <Button 
          size="sm" 
          onClick={() => navigate('/dashboard/legal')}
          className="bg-gray-600 text-white"
        >
          <Text>Ver documentos legales</Text>
        </Button>
      </div>
      
      {/* Invoice Toggle Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Generación Automática de Facturas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xl font-bold text-gray-900">
                {enabled ? 'ACTIVADO' : 'DESACTIVADO'}
              </div>
              <div className="text-sm text-gray-600 mt-1">
                {enabled ? "Las facturas se generaran automaticamente al completar citas" : "Solo se registrara deuda CxC (CxC registrada, sin facturas legales)"}
              </div>
            </div>
          </div>
          <div className="mt-4">
            <Switch
              checked={enabled}
              onCheckedChange={handleToggle}
              disabled={loading}
              className="w-5 h-7"
            />
            <div className="ml-2 text-sm text-gray-600">
              {loading ? 'Cargando...' : enabled ? 'Configuración ACTIVA' : 'Facturación DESACTIVADA'}
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Status Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Citas Completadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {invoiceStats.completed}
            </div>
            <div className="text-sm text-gray-600">
              Servicios prestados (con factura si está activado)
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">CxC Activo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              ${cxcActive.toFixed(2)}
            </div>
            <div className="text-sm text-gray-600">
              Deuda pendiente de clientes registrada en CxC
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Facturas Generadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {enabled ? invoiceStats.generated : 0}
            </div>
            <div className="text-sm text-gray-600">
              {enabled ? "Documentos legales emitidos" : "0 (facturación desactivada)"}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Compliance Notice */}
      <div className="bg-gray-50 border-l-4 border-blue-500 p-4 mt-6 rounded">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Importante</h3>
          <Text className="text-sm text-gray-600">
            La facturación es obligatoria según normativa fiscal venezolana. 
            Esta función permite cumplir con el requisito de emitir factura electrónica 
            al completar el servicio.
          </Text>
        </div>
      </div>
      
      {/* Footer Note */}
      <div className="text-center text-sm text-gray-500 mt-8">
        <Text>La facturación solo se generará si la configuración está activada. 
        Los pagos y CxC seguirán funcionando en cualquier estado.</Text>
      </div>
    </div>
  );
}

// Helper functions for stats
const useInvoiceStats = () => {
  const [stats, setStats] = useState({
    completed: 0,
    generated: 0,
    pending: 0,
    paid: 0
  });
  
  const fetchStats = async () => {
    try {
      const response = await fetch('/api/invoice-stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching invoice stats:', error);
    }
  };
  
  useEffect(() => {
    loadStats();
  }, []);
  
  return {
    ...stats,
    get completed() { return stats.completed; },
    get generated() { return stats.generated; },
    get pending() { return stats.pending; },
    get paid() { return stats.paid; }
  };
};