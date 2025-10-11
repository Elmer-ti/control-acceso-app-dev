'use client';

export default function VisitasPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-gradient mb-2">Visitas</h1>
          <p className="text-gray-600">Registro y control de visitas</p>
        </div>
        <button className="btn-glass-primary flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nueva Visita
        </button>
      </div>

      <div className="card-glass">
        <div className="flex gap-4">
          <input type="text" placeholder="Buscar visitas..." className="input-glass flex-1" />
          <input type="date" className="input-glass w-48" />
          <select className="input-glass w-48">
            <option>Todos los estados</option>
            <option>En curso</option>
            <option>Finalizada</option>
          </select>
        </div>
      </div>

      <div className="card-glass">
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="glass p-4 rounded-xl flex items-center justify-between hover:bg-white/50 transition-all">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-xl font-bold">
                  V{i}
                </div>
                <div>
                  <p className="font-bold">Visitante {i}</p>
                  <p className="text-sm text-gray-600">Visita a Depto {100 + i} • {new Date().toLocaleTimeString()}</p>
                </div>
              </div>
              <span className="badge-activo">En curso</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

