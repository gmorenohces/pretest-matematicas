"use client";

import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";

type TopicStat = {
  topic: string;
  correct: number;
  total: number;
  percentage: number;
};

type AnswerDetail = {
  questionOrder: number;
  topic: string;
  question: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
};

type StudentResult = {
  document: string;
  score: number;
  total: number;
  percentage: number;
  createdAt: string;
  weakestTopic: TopicStat | null;
  strongestTopic: TopicStat | null;
  topicStats: TopicStat[];
  answerDetails: AnswerDetail[];
};

export default function StudentDashboardPage() {
  const [document, setDocument] = useState("");
  const [password, setPassword] = useState("");
  const [isLogged, setIsLogged] = useState(false);
  const [result, setResult] = useState<StudentResult | null>(null);

  const [loadingLogin, setLoadingLogin] = useState(false);
  const [loadingResult, setLoadingResult] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoadingLogin(true);

    try {
      const response = await fetch("/api/student/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          document,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "No fue posible ingresar.");
        return;
      }

      setIsLogged(true);
      await loadResult();
    } catch {
      setError("Ocurrió un error al ingresar.");
    } finally {
      setLoadingLogin(false);
    }
  }

  async function loadResult() {
    setLoadingResult(true);
    setError("");

    try {
      const response = await fetch("/api/student/result");
      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "No fue posible cargar el resultado.");
        return;
      }

      setResult(data);
    } catch {
      setError("Ocurrió un error cargando el resultado.");
    } finally {
      setLoadingResult(false);
    }
  }

  if (!isLogged) {
    return (
      <>
        <AppHeader />

        <main className="min-h-screen bg-slate-100 flex items-center justify-center px-6">
          <section className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
            <h1 className="text-2xl font-bold text-slate-800 mb-2">
              Dashboard estudiante
            </h1>

            <p className="text-slate-600 mb-6">
              Ingrese su documento y contraseña para consultar su resultado.
            </p>

            {error && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Documento / CC
                </label>

                <input
                  type="text"
                  value={document}
                  onChange={(event) => setDocument(event.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-600"
                  placeholder="Ejemplo: 123456789"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Contraseña
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-600"
                  placeholder="Contraseña usada en el test final"
                />
              </div>

              <button
                type="submit"
                disabled={loadingLogin}
                className="w-full bg-indigo-600 text-white rounded-xl px-4 py-3 font-semibold hover:bg-indigo-700 transition disabled:opacity-60"
              >
                {loadingLogin ? "Ingresando..." : "Consultar resultado"}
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
        <section className="max-w-6xl mx-auto">
          {error && (
            <div className="mb-6 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {loadingResult && !result ? (
            <div className="bg-white rounded-2xl shadow p-8 text-center text-slate-600">
              Cargando resultado...
            </div>
          ) : !result ? (
            <div className="bg-white rounded-2xl shadow p-8 text-center">
              <h1 className="text-2xl font-bold text-slate-800 mb-4">
                Sin resultado registrado
              </h1>

              <p className="text-slate-600 mb-6">
                Aún no se encontró un test final enviado para este documento.
              </p>

              <a
                href="/pretest"
                className="inline-block bg-blue-700 text-white rounded-xl px-6 py-3 font-semibold hover:bg-blue-800 transition"
              >
                Presentar test final
              </a>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-2xl shadow p-6 mb-6">
                <h1 className="text-2xl font-bold text-slate-800 mb-2">
                  Resultado individual
                </h1>

                <p className="text-slate-600">
                  Documento: <strong>{result.document}</strong>
                </p>

                <p className="text-slate-500 text-sm mt-1">
                  Fecha: {new Date(result.createdAt).toLocaleString("es-CO")}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-6">
                <SummaryCard
                  title="Puntaje"
                  value={`${result.score}/${result.total}`}
                  subtitle="respuestas correctas"
                />

                <SummaryCard
                  title="Porcentaje"
                  value={`${result.percentage}%`}
                  subtitle="resultado total"
                />

                <SummaryCard
                  title="Mayor refuerzo"
                  value={
                    result.weakestTopic
                      ? `${result.weakestTopic.percentage}%`
                      : "N/A"
                  }
                  subtitle={result.weakestTopic?.topic || "Sin datos"}
                />

                <SummaryCard
                  title="Mayor dominio"
                  value={
                    result.strongestTopic
                      ? `${result.strongestTopic.percentage}%`
                      : "N/A"
                  }
                  subtitle={result.strongestTopic?.topic || "Sin datos"}
                />
              </div>

              <section className="bg-white rounded-2xl shadow p-6 mb-6">
                <h2 className="text-xl font-bold text-slate-800 mb-4">
                  Estadísticas por tema
                </h2>

                <div className="space-y-5">
                  {[...result.topicStats]
                    .sort((a, b) => a.percentage - b.percentage)
                    .map((topic) => (
                      <div key={topic.topic}>
                        <div className="flex justify-between gap-4 text-sm mb-2">
                          <span className="font-medium text-slate-700">
                            {topic.topic}
                          </span>
                          <span className="font-semibold text-slate-800">
                            {topic.correct}/{topic.total} — {topic.percentage}%
                          </span>
                        </div>

                        <div className="w-full bg-slate-200 rounded-full h-3">
                          <div
                            className="bg-indigo-600 h-3 rounded-full"
                            style={{ width: `${topic.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </section>

              <section className="bg-white rounded-2xl shadow p-6">
                <h2 className="text-xl font-bold text-slate-800 mb-4">
                  Detalle de respuestas
                </h2>

                <div className="grid gap-4">
                  {result.answerDetails.map((answer) => (
                    <article
                      key={answer.questionOrder}
                      className="border border-slate-200 rounded-xl p-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                        <p className="font-semibold text-slate-800">
                          Pregunta {answer.questionOrder}
                        </p>

                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-full ${
                            answer.isCorrect
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {answer.isCorrect ? "Correcta" : "Incorrecta"}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 mb-2">
                        {answer.topic}
                      </p>

                      <p className="text-slate-700 mb-3">{answer.question}</p>

                      <div className="text-sm text-slate-600">
                        <p>
                          Su respuesta:{" "}
                          <strong>
                            {answer.selectedOption === "Z"
                              ? "Sin responder"
                              : answer.selectedOption}
                          </strong>
                        </p>

                        {!answer.isCorrect && (
                          <p>
                            Respuesta correcta:{" "}
                            <strong>{answer.correctOption}</strong>
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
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

      <p className="text-sm text-slate-600">{subtitle}</p>
    </article>
  );
}
