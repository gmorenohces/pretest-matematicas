export function AppHeader() {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <a href="/" className="text-xl font-bold text-slate-800">
          Test Final Matemáticas
        </a>

        <nav className="flex flex-wrap gap-2 text-sm">
          <a
            href="/"
            className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
          >
            Inicio
          </a>

          <a
            href="/pretest"
            className="px-4 py-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
          >
            Test Final
          </a>

          <a
            href="/dashboard-estudiante"
            className="px-4 py-2 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition"
          >
            Dashboard estudiante
          </a>

          <a
            href="/dashboard"
            className="px-4 py-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
          >
            Dashboard docente
          </a>
        </nav>
      </div>
    </header>
  );
}
