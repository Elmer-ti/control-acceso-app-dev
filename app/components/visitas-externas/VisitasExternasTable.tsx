'use client';
import { Box, Table } from '@mui/material';

import { VisitaExterna } from '@/app/services/visitas-externas.service'; // Comentado: imports no utilizados

interface VisitasExternasTableProps {
  visitas: VisitaExterna[];
  onEdit: (visita: VisitaExterna) => void;
  onRegistrarSalida: (id: number) => void;
}

export default function VisitasExternasTable({ 
  visitas, 
  onEdit, 
  onRegistrarSalida 
}: VisitasExternasTableProps) {
  const getEstadoBadge = (estado: string) => {
    const badges: Record<string, string> = {
      activa: 'bg-green-100 text-green-800',
      completada: 'bg-gray-100 text-gray-800',
      cancelada: 'bg-red-100 text-red-800',
    };
    return badges[estado] || 'bg-gray-100 text-gray-800';
  };

  const getEstadoLabel = (estado: string) => {
    const labels: Record<string, string> = {
      activa: 'Activa',
      completada: 'Completada',
      cancelada: 'Cancelada',
    };
    return labels[estado] || estado;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-blue-600 text-white">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-medium">Nombre Completo</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Documento</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Empresa</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Vehículo</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Fecha Ingreso</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Fecha Salida</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Estado</th>
              <th className="px-6 py-3 text-left text-sm font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {visitas.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                  <div className="flex flex-col items-center">
                    <svg className="w-12 h-12 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                    </svg>
                    <p className="text-lg font-medium text-gray-900 mb-2">No se encontraron visitas externas</p>
                    <p className="text-sm text-gray-500">Intenta ajustar los filtros o crear una nueva visita externa</p>
                  </div>
                </td>
              </tr>
            ) : (
              visitas.map((visita) => (
                <tr key={visita.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900">{visita.nombre_completo}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {visita.tipo_documento} {visita.documento}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {visita.empresa || '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {visita.vehiculo_placa ? (
                      <div>
                        <div className="font-medium">{visita.vehiculo_placa}</div>
                        <div className="text-xs text-gray-500">{visita.vehiculo_modelo}</div>
                      </div>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    <div>{visita.fecha_entrada}</div>
                    {visita.hora_entrada && (
                      <div className="text-xs text-gray-500">{visita.hora_entrada}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {visita.fecha_salida ? (
                      <div>
                        <div>{visita.fecha_salida}</div>
                        {visita.hora_salida && (
                          <div className="text-xs text-gray-500">{visita.hora_salida}</div>
                        )}
                      </div>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEstadoBadge(visita.estado)}`}>
                      {getEstadoLabel(visita.estado)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => onEdit(visita)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Ver detalles"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      {visita.estado === 'activa' && visita.id && (
                        <button
                          onClick={() => onRegistrarSalida(visita.id!)}
                          className="text-green-600 hover:text-green-800"
                          title="Registrar salida"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

