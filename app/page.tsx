export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center px-6">
      <section className="max-w-3xl w-full bg-white rounded-2xl shadow-lg p-8 text-center">
        <h1 className="text-3xl font-bold text-slate-800 mb-4">
          Test Final - Matemáticas Aplicadas
        </h1>

        <p className="text-slate-600 mb-8">
          Curso introductorio de matemáticas aplicadas para ciencias de la
          salud.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <a
            href="/pretest"
            className="bg-blue-700 text-white px-6 py-4 rounded-xl font-semibold hover:bg-blue-800 transition"
          >
            Presentar Test Final
          </a>

          <a
            href="/dashboard-estudiante"
            className="bg-indigo-600 text-white px-6 py-4 rounded-xl font-semibold hover:bg-indigo-700 transition"
          >
            Dashboard estudiante
          </a>

          <a
            href="/dashboard"
            className="bg-emerald-600 text-white px-6 py-4 rounded-xl font-semibold hover:bg-emerald-700 transition"
          >
            Dashboard docente
          </a>
        </div>
      </section>
    </main>
  );
}
