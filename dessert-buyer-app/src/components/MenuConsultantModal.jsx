import React, { useState, useEffect } from 'react';
import { fetchMenuConsultantQuestions, consultMenuApi } from '../services/api';

export default function MenuConsultantModal({ isOpen, onClose, onAddToCart, user }) {
  const [questions, setQuestions] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadQuestions();
    }
  }, [isOpen]);

  const loadQuestions = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setCurrentStep(0);
    setAnswers({});
    try {
      const data = await fetchMenuConsultantQuestions();
      setQuestions(data || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat pertanyaan sommelier.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (factKey, factValue) => {
    setAnswers(prev => ({ ...prev, [factKey]: factValue }));
  };

  const handleNext = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleConsult();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleConsult = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await consultMenuApi(answers, user?.user_id || null);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Gagal melakukan inferensi forward chaining.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const currentQ = questions[currentStep];
  const isCurrentAnswered = currentQ && currentQ.options.some(opt => answers[opt.fact_key] === opt.fact_value);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-amber-200 flex flex-col max-h-[90vh]">
        {/* Header Sommelier */}
        <div className="bg-gradient-to-r from-amber-900 via-amber-800 to-amber-900 p-6 text-white relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-amber-700/80 border border-amber-400/50 flex items-center justify-center text-2xl shadow-inner">
                🍷
              </div>
              <div>
                <span className="text-[10px] tracking-wider uppercase font-bold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-500/30">
                  Expert System · Forward Chaining
                </span>
                <h3 className="text-xl font-bold tracking-tight text-white mt-1">
                  Dessert Sommelier Consultant
                </h3>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-amber-200 hover:text-white p-1 rounded-lg hover:bg-amber-800/60 transition-colors"
            >
              ✕
            </button>
          </div>
          <p className="text-xs text-amber-200/90 mt-2">
            Konsultan cerdas bintang lima yang menalar fakta preferensi Anda untuk menemukan pasangan dessert terlezat & aman.
          </p>

          {/* Progress Bar (Jika belum hasil) */}
          {!result && questions.length > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-[11px] text-amber-300 font-semibold mb-1">
                <span>Langkah {currentStep + 1} dari {questions.length}</span>
                <span>{Math.round(((currentStep + 1) / questions.length) * 100)}% Selesai</span>
              </div>
              <div className="w-full bg-amber-950/80 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-amber-400 h-full transition-all duration-300 rounded-full"
                  style={{ width: `${((currentStep + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {loading && (
            <div className="py-12 text-center text-brown-600">
              <div className="animate-spin text-3xl mb-3">🧁</div>
              <p className="text-sm font-medium">Menghubungkan ke basis pengetahuan pakar sommelier...</p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm mb-4">
              <span className="font-bold">Error:</span> {error}
            </div>
          )}

          {/* Sesi Tanya Jawab (Wizard) */}
          {!loading && !result && currentQ && (
            <div className="space-y-4">
              <div>
                <h4 className="text-lg font-bold text-brown-900 leading-snug">
                  {currentQ.question_text}
                </h4>
                {currentQ.helper_text && (
                  <p className="text-xs text-brown-500 mt-1 italic">
                    💡 {currentQ.helper_text}
                  </p>
                )}
              </div>

              {/* Opsi Jawaban */}
              <div className="space-y-2 pt-2">
                {currentQ.options.map((opt) => {
                  const isSelected = answers[opt.fact_key] === opt.fact_value;
                  return (
                    <button
                      key={opt.option_id}
                      type="button"
                      onClick={() => handleSelectOption(opt.fact_key, opt.fact_value)}
                      className={`w-full p-4 rounded-xl text-left border-2 transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-amber-600 bg-amber-50/80 shadow-sm font-semibold text-brown-900'
                          : 'border-brown-200 bg-white hover:border-amber-400 hover:bg-brown-50/50 text-brown-800'
                      }`}
                    >
                      <span className="text-sm">{opt.option_label}</span>
                      <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs ${
                        isSelected ? 'border-amber-600 bg-amber-600 text-white' : 'border-brown-300'
                      }`}>
                        {isSelected && '✓'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hasil Inferensi Forward Chaining */}
          {result && (
            <div className="space-y-5 animate-fade-in">
              {result.top_recommendation ? (
                <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-400/80 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-3 py-1 bg-amber-600 text-white text-xs font-bold rounded-full shadow-sm flex items-center gap-1">
                      ⭐ Rekomendasi Utama Sommelier
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-900 bg-amber-200/70 px-2 py-0.5 rounded-md">
                      Confidence: {(result.top_recommendation.confidence_score * 100).toFixed(0)}%
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 items-center">
                    <img
                      src={result.top_recommendation.image}
                      alt={result.top_recommendation.dessert_name}
                      className="w-28 h-28 object-cover rounded-xl shadow-md border border-amber-200 flex-shrink-0"
                    />
                    <div className="flex-1 text-center sm:text-left">
                      <h4 className="text-xl font-extrabold text-brown-900">
                        {result.top_recommendation.dessert_name}
                      </h4>
                      <p className="text-amber-800 font-bold text-base mt-0.5">
                        Rp {result.top_recommendation.price.toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs text-brown-500 mt-1">
                        Sisa Stok: <span className="font-semibold text-brown-800">{result.top_recommendation.stock} porsi</span>
                      </p>
                    </div>
                  </div>

                  {/* Alasan Pakar / Reasoning */}
                  <div className="mt-4 p-3.5 bg-white rounded-xl border border-amber-200 text-brown-800 text-xs leading-relaxed">
                    <span className="font-bold text-amber-900 block mb-1">
                      🧑‍🍳 Catatan Analisis Sommelier:
                    </span>
                    "{result.top_recommendation.reasoning}"
                  </div>

                  {/* Tombol Add to Cart Langsung */}
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => {
                        const rec = result.top_recommendation;
                        onAddToCart({
                          dessert_id: rec.dessert_id,
                          name: rec.dessert_name,
                          price: rec.price,
                          stock: rec.stock,
                          image: rec.image
                        }, 1);
                        onClose();
                      }}
                      disabled={result.top_recommendation.stock <= 0}
                      className="flex-1 py-3 px-4 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm"
                    >
                      <span>🛒</span>
                      {result.top_recommendation.stock > 0 ? 'Pesan Menu Rekomendasi Ini' : 'Stok Habis'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 bg-brown-50 rounded-2xl border border-brown-200 p-6">
                  <span className="text-3xl">🧐</span>
                  <h4 className="text-base font-bold text-brown-900 mt-2">Tidak Ditemukan Kecocokan 100%</h4>
                  <p className="text-xs text-brown-600 mt-1">
                    Kombinasi preferensi atau batasan alergi Anda saat ini belum memiliki aturan langsung. Coba ulangi dengan kombinasi preferensi lain.
                  </p>
                </div>
              )}

              {/* Rekomendasi Alternatif Lainnya jika ada */}
              {result.all_matches && result.all_matches.length > 1 && (
                <div>
                  <h5 className="text-xs font-bold text-brown-700 uppercase tracking-wider mb-2">
                    Kandidat Alternatif Lainnya
                  </h5>
                  <div className="space-y-2">
                    {result.all_matches.slice(1).map(match => (
                      <div key={match.dessert_id} className="p-3 bg-white rounded-xl border border-brown-200 flex items-center justify-between hover:bg-brown-50 transition-colors">
                        <div className="flex items-center gap-3">
                          <img src={match.image} alt={match.dessert_name} className="w-10 h-10 object-cover rounded-lg" />
                          <div>
                            <p className="text-xs font-bold text-brown-900">{match.dessert_name}</p>
                            <p className="text-[11px] text-brown-600">Rp {match.price.toLocaleString('id-ID')} · Kecocokan: {(match.confidence_score * 100).toFixed(0)}%</p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            onAddToCart({
                              dessert_id: match.dessert_id,
                              name: match.dessert_name,
                              price: match.price,
                              stock: match.stock,
                              image: match.image
                            }, 1);
                            onClose();
                          }}
                          className="px-3 py-1.5 bg-brown-100 hover:bg-amber-100 text-brown-800 text-xs font-bold rounded-lg transition-colors"
                        >
                          + Pilih
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 bg-brown-50 border-t border-brown-200 flex justify-between items-center">
          {!result ? (
            <>
              <button
                type="button"
                onClick={handleBack}
                disabled={currentStep === 0}
                className="px-4 py-2 rounded-xl text-xs font-bold text-brown-700 bg-white border border-brown-200 hover:bg-brown-100 disabled:opacity-40 transition-colors"
              >
                ← Sebelumnya
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={!isCurrentAnswered || submitting}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300 shadow-md transition-all flex items-center gap-1.5"
              >
                {submitting ? 'Menganalisis...' : currentStep === questions.length - 1 ? 'Temukan Rekomendasi 🎯' : 'Selanjutnya →'}
              </button>
            </>
          ) : (
            <div className="w-full flex justify-between items-center">
              <button
                type="button"
                onClick={loadQuestions}
                className="px-4 py-2 rounded-xl text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 transition-colors"
              >
                🔄 Konsultasi Ulang
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-brown-700 bg-white border border-brown-200 hover:bg-brown-100 transition-colors"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

