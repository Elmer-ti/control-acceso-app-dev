'use client';

export default function ResidentesPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-gradient mb-2">Residentes</h1>
          <p className="text-gray-600">Gestión de residentes del condominio</p>
        </div>
        <button className="btn-glass-primary flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nuevo Residente
        </button>
      </div>

      <div className="card-glass">
        <input type="text" placeholder="Buscar residentes..." className="input-glass w-full" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="card-glass hover:scale-105 transition-transform cursor-pointer">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center text-white text-2xl font-bold">
                R{i}
              </div>
              <div>
                <h3 className="font-bold text-lg">Residente {i}</h3>
                <p className="text-sm text-gray-600">Depto {100 + i}</p>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <p className="flex justify-between">
                <span className="text-gray-600">RUN:</span>
                <span className="font-semibold">12.345.678-9</span>
              </p>
              <p className="flex justify-between">
                <span className="text-gray-600">Teléfono:</span>
                <span className="font-semibold">+56 9 1234 5678</span>
              </p>
              <p className="flex justify-between">
                <span className="text-gray-600">Estado:</span>
                <span className="badge-activo">Activo</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

