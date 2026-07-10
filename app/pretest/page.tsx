"use client";

import { AppHeader } from "@/components/AppHeader";
import { useEffect, useState } from "react";

type Question = {
  id: number;
  order: number;
  topic: string;
  questionType: string;
  text: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
};

type SubmitResult = {
  message: string;
  score: number;
  total: number;
  percentage: number;
};

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0",
  )}`;
}

export default function PretestPage() {
  const [document, setDocument] = useState("");
  const [password, setPassword] = useState("");
  const [isLogged, setIsLogged] = useState(false);
  const [hasAttempt, setHasAttempt] = useState(false);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const [loading, setLoading] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [result, setResult] = useState<SubmitResult | null>(null);

  const [pretestExpiresAt, setPretestExpiresAt] = useState<string | null>(null);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number | null>(null);
  const [autoSubmitted, setAutoSubmitted] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setResult(null);
    setLoading(true);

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
        setError(data.message || "No fue posible iniciar sesión.");
        return;
      }

      setIsLogged(true);
      setHasAttempt(Boolean(data.hasAttempt));
      if (data.pretestExpiresAt) {
        setPretestExpiresAt(data.pretestExpiresAt);
      }
    } catch {
      setError("Ocurrió un error al ingresar.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isLogged || hasAttempt) return;

    async function loadQuestions() {
      setLoadingQuestions(true);
      setError("");

      try {
        const response = await fetch("/api/questions");
        const data = await response.json();

        if (!response.ok) {
          setError("No fue posible cargar las preguntas.");
          return;
        }

        setQuestions(data.questions || []);
      } catch {
        setError("Ocurrió un error cargando las preguntas.");
      } finally {
        setLoadingQuestions(false);
      }
    }

    loadQuestions();
  }, [isLogged, hasAttempt]);

  useEffect(() => {
    if (
      !isLogged ||
      hasAttempt ||
      !pretestExpiresAt ||
      result ||
      questions.length !== 20
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      const expiresTime = new Date(pretestExpiresAt).getTime();
      const now = Date.now();

      const secondsLeft = Math.max(0, Math.floor((expiresTime - now) / 1000));

      setTimeLeftSeconds(secondsLeft);

      if (secondsLeft === 0 && !autoSubmitted) {
        setAutoSubmitted(true);
        window.clearInterval(interval);
        handleSubmit(true);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [
    isLogged,
    hasAttempt,
    pretestExpiresAt,
    result,
    autoSubmitted,
    questions.length,
  ]);
  function handleAnswerChange(questionId: number, selectedOption: string) {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: selectedOption,
    }));
  }

  async function handleSubmit(isAutomatic = false) {
    setError("");
    setResult(null);

    if (questions.length !== 20) {
      setError(
        isAutomatic
          ? "El tiempo terminó, pero las preguntas aún no estaban listas. Intente recargar la página."
          : "No se han cargado todas las preguntas.",
      );
      return;
    }

    if (!isAutomatic && Object.keys(answers).length !== 20) {
      setError("Debe responder las 20 preguntas antes de enviar.");
      return;
    }

    if (!isAutomatic) {
      const confirmSubmit = window.confirm(
        "¿Está seguro de enviar el test final? Después de enviarlo no podrá modificar sus respuestas.",
      );

      if (!confirmSubmit) return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          answers: questions.map((question) => ({
            questionId: question.id,
            selectedOption: answers[question.id],
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "No fue posible enviar el test final.");
        return;
      }

      setResult({
        ...data,
        message: isAutomatic
          ? "El tiempo terminó. El test final fue enviado automáticamente."
          : data.message,
      });

      setHasAttempt(true);
    } catch {
      setError("Ocurrió un error enviando el test final.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!isLogged) {
    return (
      <>
        <AppHeader />
        <main className="min-h-screen bg-slate-100 flex items-center justify-center px-6">
          <section className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
            <h1 className="text-2xl font-bold text-slate-800 mb-2">
              Test Final Matemáticas
            </h1>

            <p className="text-slate-600 mb-6">
              Ingrese su número de documento y una contraseña para presentar el
              test final.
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
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-600"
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
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="Mínimo 4 caracteres"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-700 text-white rounded-xl px-4 py-3 font-semibold hover:bg-blue-800 transition disabled:opacity-60"
              >
                {loading ? "Ingresando..." : "Ingresar al test final"}
              </button>
            </form>
          </section>
        </main>
      </>
    );
  }

  if (hasAttempt && !result) {
    return (
      <>
        <AppHeader />
        <main className="min-h-screen bg-slate-100 flex items-center justify-center px-6">
          <section className="max-w-lg w-full bg-white rounded-2xl shadow-lg p-8 text-center">
            <h1 className="text-2xl font-bold text-slate-800 mb-4">
              Test final ya presentado
            </h1>

            <p className="text-slate-600 mb-6">
              Este documento ya tiene un intento registrado. Las respuestas solo
              pueden enviarse una vez.
            </p>

            <a
              href="/"
              className="inline-block bg-slate-800 text-white rounded-xl px-6 py-3 font-semibold hover:bg-slate-900 transition"
            >
              Volver al inicio
            </a>
          </section>
        </main>
      </>
    );
  }

  if (result) {
    return (
      <>
        <AppHeader />
        <main className="min-h-screen bg-slate-100 flex items-center justify-center px-6">
          <section className="max-w-lg w-full bg-white rounded-2xl shadow-lg p-8 text-center">
            <h1 className="text-2xl font-bold text-slate-800 mb-4">
              Test final enviado correctamente
            </h1>

            <p className="text-slate-600 mb-4">
              {result.message || "Su resultado fue registrado en el sistema."}
            </p>

            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6 mb-6">
              <p className="text-slate-700 text-sm mb-2">Puntaje obtenido</p>
              <p className="text-4xl font-bold text-blue-700">
                {result.score}/{result.total}
              </p>
              <p className="text-slate-600 mt-2">
                Porcentaje: {result.percentage.toFixed(1)}%
              </p>
            </div>

            <a
              href="/"
              className="inline-block bg-slate-800 text-white rounded-xl px-6 py-3 font-semibold hover:bg-slate-900 transition"
            >
              Finalizar
            </a>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader />
      <main className="min-h-screen bg-slate-100 px-6 py-8">
        <section className="max-w-5xl mx-auto">
          <div className="bg-white rounded-2xl shadow p-6 mb-6">
            <h1 className="text-2xl font-bold text-slate-800 mb-2">
              Test Final Matemáticas
            </h1>

            <p className="text-slate-600">
              Responda las 20 preguntas. Cada pregunta tiene una única respuesta
              correcta.
            </p>

            <div className="mt-4 text-sm text-slate-500">
              Documento registrado: <strong>{document}</strong>
            </div>
            {timeLeftSeconds !== null && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800 font-semibold">
                Tiempo restante: {formatTime(timeLeftSeconds)}
              </div>
            )}
          </div>

          {error && (
            <div className="mb-6 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {loadingQuestions ? (
            <div className="bg-white rounded-2xl shadow p-8 text-center text-slate-600">
              Cargando preguntas...
            </div>
          ) : questions.length === 0 ? (
            <div className="bg-white rounded-2xl shadow p-8 text-center text-slate-600">
              No se encontraron preguntas cargadas.
            </div>
          ) : (
            <div className="space-y-5">
              {questions.map((question) => (
                <article
                  key={question.id}
                  className="bg-white rounded-2xl shadow p-6"
                >
                  <div className="flex flex-col gap-1 mb-4">
                    <span className="text-sm font-semibold text-blue-700">
                      Pregunta {question.order}
                    </span>
                    <span className="text-xs text-slate-500">
                      {question.topic} · {question.questionType}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-800 mb-4">
                    {question.text}
                  </h2>

                  <div className="grid gap-3">
                    {[
                      ["A", question.optionA],
                      ["B", question.optionB],
                      ["C", question.optionC],
                      ["D", question.optionD],
                    ].map(([option, label]) => (
                      <label
                        key={option}
                        className={`flex items-center gap-3 border rounded-xl px-4 py-3 cursor-pointer transition ${
                          answers[question.id] === option
                            ? "border-blue-600 bg-blue-50"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          value={option}
                          checked={answers[question.id] === option}
                          onChange={() =>
                            handleAnswerChange(question.id, option)
                          }
                          className="h-4 w-4"
                        />
                        <span className="font-semibold text-slate-700">
                          {option}.
                        </span>
                        <span className="text-slate-700">{label}</span>
                      </label>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="sticky bottom-0 mt-8 bg-slate-100 py-4">
            <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-slate-600 text-sm">
                Respondidas: <strong>{Object.keys(answers).length}</strong> / 20
              </p>

              <button
                onClick={() => handleSubmit(false)}
                disabled={submitting || Object.keys(answers).length !== 20}
                className="bg-emerald-600 text-white rounded-xl px-6 py-3 font-semibold hover:bg-emerald-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? "Enviando..." : "Enviar test final"}
              </button>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
