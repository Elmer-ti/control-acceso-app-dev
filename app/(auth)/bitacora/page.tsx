'use client';

export default function BitacoraPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold text-gradient mb-2">Bitácora de Auditoría</h1>
        <p className="text-gray-600">Registro de todas las acciones del sistema</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Eventos', value: '12,456', color: 'from-indigo-500 to-purple-600' },
          { label: 'Hoy', value: '234', color: 'from-green-500 to-emerald-600' },
          { label: 'Esta Semana', value: '1,234', color: 'from-cyan-500 to-blue-600' },
          { label: 'Este Mes', value: '5,678', color: 'from-pink-500 to-rose-600' },
        ].map((stat, i) => (
          <div key={i} className="card-glass">
            <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
            <p className="text-2xl font-bold text-gradient">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="card-glass">
        <input type="text" placeholder="Buscar en la bitácora..." className="input-glass w-full" />
      </div>

      <div className="card-glass">
        <div className="space-y-2">
          {[
            { accion: 'Usuario creó nuevo residente', usuario: 'Admin', tiempo: 'Hace 5 minutos', tipo: 'CREATE' },
            { accion: 'Usuario actualizó visita #123', usuario: 'Supervisor', tiempo: 'Hace 15 minutos', tipo: 'UPDATE' },
            { accion: 'Usuario eliminó acceso', usuario: 'Admin', tiempo: 'Hace 30 minutos', tipo: 'DELETE' },
            { accion: 'Usuario inició sesión', usuario: 'Operador', tiempo: 'Hace 1 hora', tipo: 'LOGIN' },
            { accion: 'Usuario modificó configuración', usuario: 'Admin', tiempo: 'Hace 2 horas', tipo: 'UPDATE' },
          ].map((evento, i) => (
            <div key={i} className="glass p-4 rounded-xl hover:bg-white/50 transition-all">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{evento.accion}</p>
                  <p className="text-sm text-gray-600">{evento.usuario} • {evento.tiempo}</p>
                </div>
                <span className={`glass px-3 py-1 rounded-full text-xs font-medium ${
                  evento.tipo === 'CREATE' ? 'bg-green-500/20 text-green-700' :
                  evento.tipo === 'UPDATE' ? 'bg-blue-500/20 text-blue-700' :
                  evento.tipo === 'DELETE' ? 'bg-red-500/20 text-red-700' :
                  'bg-gray-500/20 text-gray-700'
                }`}>
                  {evento.tipo}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

