"use client";

import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";

type TopicStat = {
  topic: string;
  correct: number;
  total: number;
  percentage: number;
};

type StudentTopic = {
  topic: string;
  correct: number;
  total: number;
  percentage: number;
};

type StudentStat = {
  document: string;
  score: number;
  total: number;
  percentage: number;
  createdAt: string;
  topics: StudentTopic[];
};

type DashboardStats = {
  summary: {
    totalAttempts: number;
    averagePercentage: number;
    weakestTopic: TopicStat | null;
    strongestTopic: TopicStat | null;
  };
  topicStats: TopicStat[];
  studentStats: StudentStat[];
};

export default function DashboardPage() {
  const [password, setPassword] = useState("");
  const [isLogged, setIsLogged] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  const [loadingLogin, setLoadingLogin] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [error, setError] = useState("");

  const [examActive, setExamActive] = useState(false);
  const [loadingExamControl, setLoadingExamControl] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoadingLogin(true);

    try {
      const response = await fetch("/api/dashboard/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "No fue posible ingresar al dashboard.");
        return;
      }

      setIsLogged(true);
      await loadStats();
      await loadExamControl();
    } catch {
      setError("Ocurrió un error al ingresar.");
    } finally {
      setLoadingLogin(false);
    }
  }

  async function loadStats() {
    setLoadingStats(true);
    setError("");

    try {
      const response = await fetch("/api/dashboard/stats");
      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "No fue posible cargar las estadísticas.");
        return;
      }

      setStats(data);
    } catch {
      setError("Ocurrió un error cargando las estadísticas.");
    } finally {
      setLoadingStats(false);
    }
  }

  async function loadExamControl() {
    try {
      const response = await fetch("/api/dashboard/exam-control");
      const data = await response.json();

      if (response.ok) {
        setExamActive(Boolean(data.control?.isActive));
      }
    } catch {
      console.error("No fue posible consultar el estado del test final.");
    }
  }

  async function toggleExamControl() {
    const confirmMessage = examActive
      ? "¿Desea desactivar el test final? Los estudiantes ya no podrán ingresar ni enviar respuestas."
      : "¿Desea activar el test final para los estudiantes? Desde ese momento podrán ingresar y responder.";

    const confirmAction = window.confirm(confirmMessage);

    if (!confirmAction) return;

    setLoadingExamControl(true);
    setError("");

    try {
      const response = await fetch("/api/dashboard/exam-control", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isActive: !examActive,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.message || "No fue posible actualizar el estado del test final.",
        );
        return;
      }

      setExamActive(Boolean(data.control?.isActive));
    } catch {
      setError("Ocurrió un error actualizando el estado del test final.");
    } finally {
      setLoadingExamControl(false);
    }
  }

  if (!isLogged) {
    return (
      <>
        <AppHeader />
        <main className="min-h-screen bg-slate-100 flex items-center justify-center px-6">
          <section className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
            <h1 className="text-2xl font-bold text-slate-800 mb-2">
              Dashboard docente
            </h1>

            <p className="text-slate-600 mb-6">
              Ingrese la clave docente para consultar los resultados del test
              final.
            </p>

            {error && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Clave docente
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-600"
                  placeholder="Ingrese la clave del dashboard"
                />
              </div>

              <button
                type="submit"
                disabled={loadingLogin}
                className="w-full bg-emerald-600 text-white rounded-xl px-4 py-3 font-semibold hover:bg-emerald-700 transition disabled:opacity-60"
              >
                {loadingLogin ? "Ingresando..." : "Ingresar"}
              </button>
            </form>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader />
      <main className="min-h-screen bg-slate-100 px-6 py-8">
        <section className="max-w-7xl mx-auto">
          <div className="bg-white rounded-2xl shadow p-6 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Dashboard docente
              </h1>

              <p className="text-slate-600">
                Resultados generales e individuales del Test Final Matemáticas.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={loadStats}
                disabled={loadingStats}
                className="bg-slate-800 text-white rounded-xl px-5 py-3 font-semibold hover:bg-slate-900 transition disabled:opacity-60"
              >
                {loadingStats ? "Actualizando..." : "Actualizar datos"}
              </button>

              <button
                onClick={toggleExamControl}
                disabled={loadingExamControl}
                className={`rounded-xl px-5 py-3 font-semibold transition disabled:opacity-60 ${
                  examActive
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-amber-600 text-white hover:bg-amber-700"
                }`}
              >
                {loadingExamControl
                  ? "Actualizando..."
                  : examActive
                    ? "Desactivar Test Final"
                    : "Activar Test Final"}
              </button>
            </div>
          </div>

          <div
            className={`mb-6 rounded-xl border px-4 py-3 text-sm font-semibold ${
              examActive
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-amber-50 border-amber-200 text-amber-700"
            }`}
          >
            Estado del Test Final: {examActive ? "Activo" : "Inactivo"}
          </div>

          {error && (
            <div className="mb-6 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {loadingStats && !stats ? (
            <div className="bg-white rounded-2xl shadow p-8 text-center text-slate-600">
              Cargando estadísticas...
            </div>
          ) : !stats ? (
            <div className="bg-white rounded-2xl shadow p-8 text-center text-slate-600">
              No hay estadísticas disponibles.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-6">
                <SummaryCard
                  title="Estudiantes"
                  value={stats.summary.totalAttempts}
                  subtitle="pretests enviados"
                />

                <SummaryCard
                  title="Promedio general"
                  value={`${stats.summary.averagePercentage}%`}
                  subtitle="rendimiento grupal"
                />

                <SummaryCard
                  title="Mayor refuerzo"
                  value={
                    stats.summary.weakestTopic?.percentage !== undefined
                      ? `${stats.summary.weakestTopic.percentage}%`
                      : "N/A"
                  }
                  subtitle={stats.summary.weakestTopic?.topic || "Sin datos"}
                />

                <SummaryCard
                  title="Mayor dominio"
                  value={
                    stats.summary.strongestTopic?.percentage !== undefined
                      ? `${stats.summary.strongestTopic.percentage}%`
                      : "N/A"
                  }
                  subtitle={stats.summary.strongestTopic?.topic || "Sin datos"}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <TopicTable topicStats={stats.topicStats} />
                <TopicBars topicStats={stats.topicStats} />
              </div>

              <StudentTable students={stats.studentStats} />
            </>
          )}
        </section>
      </main>
    </>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string | number;
  subtitle: string;
}) {
  return (
    <article className="bg-white rounded-2xl shadow p-6">
      <p className="text-sm font-semibold text-slate-500 mb-2">{title}</p>

      <p className="text-3xl font-bold text-slate-800 mb-2">{value}</p>

      <p className="text-sm text-slate-600 line-clamp-2">{subtitle}</p>
    </article>
  );
}

function TopicTable({ topicStats }: { topicStats: TopicStat[] }) {
  const sortedTopics = [...topicStats].sort(
    (a, b) => a.percentage - b.percentage,
  );

  return (
    <section className="bg-white rounded-2xl shadow p-6">
      <h2 className="text-xl font-bold text-slate-800 mb-4">
        Rendimiento por tema
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-500">
              <th className="py-3 pr-3">Tema</th>
              <th className="py-3 pr-3">Correctas</th>
              <th className="py-3 pr-3">Total</th>
              <th className="py-3 pr-3">%</th>
            </tr>
          </thead>

          <tbody>
            {sortedTopics.map((topic) => (
              <tr key={topic.topic} className="border-b last:border-0">
                <td className="py-3 pr-3 font-medium text-slate-700">
                  {topic.topic}
                </td>
                <td className="py-3 pr-3 text-slate-600">{topic.correct}</td>
                <td className="py-3 pr-3 text-slate-600">{topic.total}</td>
                <td className="py-3 pr-3 font-semibold text-slate-800">
                  {topic.percentage}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function TopicBars({ topicStats }: { topicStats: TopicStat[] }) {
  const sortedTopics = [...topicStats].sort(
    (a, b) => a.percentage - b.percentage,
  );

  return (
    <section className="bg-white rounded-2xl shadow p-6">
      <h2 className="text-xl font-bold text-slate-800 mb-4">
        Comparativo visual
      </h2>

      <div className="space-y-5">
        {sortedTopics.map((topic) => (
          <div key={topic.topic}>
            <div className="flex justify-between gap-4 text-sm mb-2">
              <span className="font-medium text-slate-700">{topic.topic}</span>
              <span className="font-semibold text-slate-800">
                {topic.percentage}%
              </span>
            </div>

            <div className="w-full bg-slate-200 rounded-full h-3">
              <div
                className="bg-blue-700 h-3 rounded-full"
                style={{ width: `${topic.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function StudentTable({ students }: { students: StudentStat[] }) {
  return (
    <section className="bg-white rounded-2xl shadow p-6">
      <h2 className="text-xl font-bold text-slate-800 mb-4">
        Resultados individuales
      </h2>

      {students.length === 0 ? (
        <p className="text-slate-600">
          Aún no hay estudiantes con respuestas registradas.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-slate-500">
                <th className="py-3 pr-3">Documento</th>
                <th className="py-3 pr-3">Puntaje</th>
                <th className="py-3 pr-3">%</th>
                <th className="py-3 pr-3">Fecha</th>
                <th className="py-3 pr-3">Detalle por tema</th>
              </tr>
            </thead>

            <tbody>
              {students.map((student) => (
                <tr
                  key={student.document}
                  className="border-b last:border-0 align-top"
                >
                  <td className="py-3 pr-3 font-semibold text-slate-800">
                    {student.document}
                  </td>

                  <td className="py-3 pr-3 text-slate-600">
                    {student.score}/{student.total}
                  </td>

                  <td className="py-3 pr-3 font-semibold text-slate-800">
                    {student.percentage}%
                  </td>

                  <td className="py-3 pr-3 text-slate-600">
                    {new Date(student.createdAt).toLocaleString("es-CO")}
                  </td>

                  <td className="py-3 pr-3">
                    <div className="grid gap-1">
                      {student.topics
                        .sort((a, b) => a.percentage - b.percentage)
                        .map((topic) => (
                          <span
                            key={topic.topic}
                            className="text-xs bg-slate-100 rounded-lg px-2 py-1 text-slate-700"
                          >
                            {topic.topic}: {topic.correct}/{topic.total} (
                            {topic.percentage}%)
                          </span>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
