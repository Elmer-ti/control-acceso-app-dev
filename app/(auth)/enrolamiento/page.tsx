'use client';

export default function EnrolamientoPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold text-gradient mb-2">Enrolamiento Biométrico</h1>
        <p className="text-gray-600">Registro de datos biométricos y faciales</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-glass">
          <h3 className="text-xl font-bold mb-4 text-gradient">Captura Facial</h3>
          <div className="aspect-video bg-gradient-to-br from-indigo-500/20 to-purple-600/20 rounded-xl flex items-center justify-center">
            <div className="text-center">
              <svg className="w-20 h-20 mx-auto mb-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p className="text-gray-600">Iniciar cámara para captura</p>
            </div>
          </div>
          <button className="btn-glass-primary w-full mt-4">Iniciar Captura</button>
        </div>

        <div className="card-glass">
          <h3 className="text-xl font-bold mb-4 text-gradient">Datos del Usuario</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Usuario</label>
              <select className="input-glass w-full">
                <option>Seleccionar usuario...</option>
                <option>Usuario 1</option>
                <option>Usuario 2</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Tipo de Enrolamiento</label>
              <select className="input-glass w-full">
                <option>Reconocimiento Facial</option>
                <option>Huella Dactilar</option>
                <option>Tarjeta RFID</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Observaciones</label>
              <textarea className="input-glass w-full" rows={4} placeholder="Notas adicionales..."></textarea>
            </div>
            <button className="btn-glass w-full">Guardar Enrolamiento</button>
          </div>
        </div>
      </div>

      <div className="card-glass">
        <h3 className="text-xl font-bold mb-4 text-gradient">Historial de Enrolamientos</h3>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass p-4 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white font-bold">
                  E{i}
                </div>
                <div>
                  <p className="font-bold">Usuario {i}</p>
                  <p className="text-sm text-gray-600">Reconocimiento Facial • {new Date().toLocaleDateString()}</p>
                </div>
              </div>
              <span className="badge-activo">Completado</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

