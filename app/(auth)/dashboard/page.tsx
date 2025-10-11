'use client';

export default function DashboardPage() {
  const stats = [
    { label: 'Total Usuarios', value: '1,234', icon: '👥', color: 'from-indigo-500 to-purple-600' },
    { label: 'Residentes', value: '567', icon: '🏠', color: 'from-pink-500 to-rose-600' },
    { label: 'Visitas Hoy', value: '89', icon: '👋', color: 'from-cyan-500 to-blue-600' },
    { label: 'Accesos', value: '2,456', icon: '🔐', color: 'from-green-500 to-emerald-600' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-gradient mb-2">Dashboard</h1>
        <p className="text-gray-600">Bienvenido al sistema de control de acceso</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="card-glass">
            <div className="flex items-center justify-between mb-4">
              <span className="text-4xl">{stat.icon}</span>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
            </div>
            <p className="text-gray-600 text-sm mb-1">{stat.label}</p>
            <p className="text-3xl font-bold text-gradient">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-glass">
          <h3 className="text-xl font-bold mb-4 text-gradient">Actividad Reciente</h3>
          <div className="h-64 flex items-center justify-center text-gray-400">
            <p>Gráfico de actividad</p>
          </div>
        </div>
        <div className="card-glass">
          <h3 className="text-xl font-bold mb-4 text-gradient">Accesos por Hora</h3>
          <div className="h-64 flex items-center justify-center text-gray-400">
            <p>Gráfico de accesos</p>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card-glass">
        <h3 className="text-xl font-bold mb-4 text-gradient">Últimos Accesos</h3>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="glass p-4 rounded-xl flex items-center justify-between hover:bg-white/50 transition-all">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold">
                  U{i}
                </div>
                <div>
                  <p className="font-semibold">Usuario {i}</p>
                  <p className="text-sm text-gray-600">Área Principal • Hace {i} minutos</p>
                </div>
              </div>
              <span className="badge-activo">Exitoso</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

