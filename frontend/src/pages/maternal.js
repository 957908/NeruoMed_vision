import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { patientAPI, maternalAPI } from "../utils/api";
import { 
  Heart, 
  Activity, 
  Sparkles, 
  ShieldCheck, 
  AlertOctagon, 
  ShoppingBag,
  History,
  TrendingUp
} from "lucide-react";

export default function MaternalCare() {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Form State
  const [gestationalAge, setGestationalAge] = useState(3);
  const [systolic, setSystolic] = useState(120);
  const [diastolic, setDiastolic] = useState(80);
  const [weight, setWeight] = useState(65.0);
  const [fetalHeartRate, setFetalHeartRate] = useState(140);
  const [glucose, setGlucose] = useState(90);
  const [submitting, setSubmitting] = useState(false);

  // Result state
  const [latestLog, setLatestLog] = useState(null);
  const [advice, setAdvice] = useState(null);
  const [statusText, setStatusText] = useState("");

  useEffect(() => {
    patientAPI.getAll()
      .then(setPatients)
      .catch(console.error);
  }, []);

  const handlePatientChange = (e) => {
    const val = e.target.value;
    setSelectedPatientId(val);
    if (val) {
      loadPatientLogs(val);
    } else {
      setLogs([]);
    }
  };

  const loadPatientLogs = (patientId) => {
    setLoadingLogs(true);
    maternalAPI.getLogsByPatient(patientId)
      .then((data) => {
        setLogs(data);
        if (data.length > 0) {
          // Auto load advice for the latest log
          fetchAdvice(data[0].id, data[0].health_status_rating);
        } else {
          setLatestLog(null);
          setAdvice(null);
        }
      })
      .catch(console.error)
      .finally(() => setLoadingLogs(false));
  };

  const fetchAdvice = (logId, status) => {
    maternalAPI.getAdvice(logId)
      .then((data) => {
        setAdvice(data);
        setStatusText(status || data.health_status_rating);
      })
      .catch(console.error);
  };

  const handleSubmitLog = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) {
      alert("Please select a patient first.");
      return;
    }
    setSubmitting(true);
    
    const bpString = `${systolic}/${diastolic}`;
    const payload = {
      patient_id: parseInt(selectedPatientId),
      gestational_age_months: parseInt(gestationalAge),
      maternal_blood_pressure: bpString,
      maternal_weight_kg: parseFloat(weight),
      fetal_heart_rate_bpm: parseInt(fetalHeartRate),
      systolic_bp: parseInt(systolic),
      diastolic_bp: parseInt(diastolic),
      blood_glucose_mgdl: parseFloat(glucose)
    };

    try {
      const response = await maternalAPI.createLog(payload);
      setLatestLog(response);
      fetchAdvice(response.id, response.health_status_rating);
      // Reload logs history
      loadPatientLogs(selectedPatientId);
    } catch (err) {
      alert(err.message || "Failed to submit health log");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">Maternal & Fetal Care Hub</h1>
          <p className="text-slate-400 mt-1">
            Clinical advisory gateway for fetal monitoring, trimester-specific guidance, and nutritional support.
          </p>
        </div>

        {/* Patient Selection bar */}
        <div className="glass-panel p-4 rounded-2xl flex items-center gap-4">
          <label className="text-xs font-semibold uppercase text-slate-400 tracking-wider shrink-0">Select Active Patient</label>
          <select 
            value={selectedPatientId}
            onChange={handlePatientChange}
            className="glass-input block w-full max-w-md px-4 py-2.5 rounded-xl text-sm"
          >
            <option value="">-- Choose Patient Profile --</option>
            {patients.map(p => (
              <option key={p.id} value={p.id}>
                {p.patient_id} ({p.last_name}, {p.first_name})
              </option>
            ))}
          </select>
        </div>

        {selectedPatientId ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Form & History (5 Cols) */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Form panel */}
              <div className="glass-panel p-6 rounded-2xl space-y-5">
                <h3 className="text-md font-semibold text-slate-200 flex items-center gap-2 border-b border-brand-border pb-3">
                  <Activity className="h-5 w-5 text-sky-400" />
                  Log Health Indicators
                </h3>

                <form onSubmit={handleSubmitLog} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-450 mb-1.5">Gestational Month</label>
                      <select 
                        value={gestationalAge} 
                        onChange={(e)=>setGestationalAge(e.target.value)}
                        className="glass-input block w-full px-3 py-2 rounded-xl text-xs"
                      >
                        {[1,2,3,4,5,6,7,8,9].map(m => (
                          <option key={m} value={m}>Month {m}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-450 mb-1.5">Fetal Heart Rate (BPM)</label>
                      <input 
                        type="number" 
                        required 
                        value={fetalHeartRate} 
                        onChange={(e)=>setFetalHeartRate(e.target.value)}
                        className="glass-input block w-full px-3 py-2 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-450 mb-1.5">Systolic BP (mmHg)</label>
                      <input 
                        type="number" 
                        required 
                        value={systolic} 
                        onChange={(e)=>setSystolic(e.target.value)}
                        className="glass-input block w-full px-3 py-2 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-450 mb-1.5">Diastolic BP (mmHg)</label>
                      <input 
                        type="number" 
                        required 
                        value={diastolic} 
                        onChange={(e)=>setDiastolic(e.target.value)}
                        className="glass-input block w-full px-3 py-2 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-450 mb-1.5">Maternal Weight (kg)</label>
                      <input 
                        type="number" 
                        step="0.1" 
                        required 
                        value={weight} 
                        onChange={(e)=>setWeight(e.target.value)}
                        className="glass-input block w-full px-3 py-2 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-450 mb-1.5">Blood Glucose (mg/dL)</label>
                      <input 
                        type="number" 
                        required 
                        value={glucose} 
                        onChange={(e)=>setGlucose(e.target.value)}
                        className="glass-input block w-full px-3 py-2 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-4 rounded-xl text-slate-950 font-bold bg-gradient-to-r from-sky-400 to-indigo-400 hover:from-sky-350 hover:to-indigo-350 transition-colors text-xs uppercase tracking-wider"
                  >
                    {submitting ? "Analyzing..." : "Evaluate Health & Get Advice"}
                  </button>
                </form>
              </div>

              {/* History panel */}
              <div className="glass-panel p-6 rounded-2xl space-y-4">
                <h3 className="text-md font-semibold text-slate-200 flex items-center gap-2 border-b border-brand-border pb-3">
                  <History className="h-5 w-5 text-sky-400" />
                  Maternal Health Logs History
                </h3>

                {loadingLogs ? (
                  <div className="text-center py-6">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-sky-400 border-t-transparent mx-auto"></div>
                  </div>
                ) : logs.length > 0 ? (
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                    {logs.map((log) => {
                      const isHighRisk = log.health_status_rating.includes("High Risk");
                      return (
                        <div 
                          key={log.id} 
                          onClick={() => fetchAdvice(log.id, log.health_status_rating)}
                          className="p-3 rounded-xl bg-slate-900/40 border border-brand-border hover:border-sky-500/20 cursor-pointer flex justify-between items-center text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-300">Month {log.gestational_age_months}</span>
                            <div className="text-slate-500 mt-1">BP: {log.maternal_blood_pressure} | Glucose: {log.blood_glucose_mgdl} mg/dL</div>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full font-semibold ${isHighRisk ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"}`}>
                            {log.health_status_rating.split(" ")[0]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-slate-500 text-xs text-center py-6">No health records logged yet for this patient.</p>
                )}
              </div>

            </div>

            {/* Right Column: AI Analysis & Shopping (7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
              
              {advice ? (
                <>
                  {/* Fetal Evaluation Risk Banner */}
                  <div className={`p-5 rounded-2xl border flex items-start gap-4 ${statusText.includes("High Risk") ? "bg-rose-500/10 border-rose-500/20 text-rose-200" : statusText.includes("Borderline") ? "bg-amber-500/10 border-amber-500/20 text-amber-200" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-200"}`}>
                    {statusText.includes("High Risk") ? (
                      <AlertOctagon className="h-6 w-6 text-rose-400 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldCheck className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Diagnosis Assessment</span>
                      <h4 className="text-lg font-bold mt-0.5">{statusText}</h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        Evaluated against standard clinical trimesters. Heart rate, blood glucose, and preeclampsia arterial metrics parsed automatically.
                      </p>
                    </div>
                  </div>

                  {/* Dos and Donts clinical recommendations */}
                  <div className="glass-panel p-6 rounded-2xl space-y-5">
                    <h3 className="text-md font-semibold text-slate-200 flex items-center gap-2 border-b border-brand-border pb-3">
                      <Sparkles className="h-5 w-5 text-sky-400" />
                      Clinical Advisory Guidelines
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs leading-relaxed">
                      {/* Dos */}
                      <div className="space-y-3">
                        <span className="font-bold text-emerald-400 uppercase tracking-wide block text-[10px]">Things to do (Dos)</span>
                        <ul className="list-disc list-inside space-y-2 text-slate-300">
                          {advice.clinical_guidelines.dos.map((item, idx) => (
                            <li key={idx} className="marker:text-emerald-400">{item}</li>
                          ))}
                        </ul>
                      </div>
                      {/* Donts */}
                      <div className="space-y-3">
                        <span className="font-bold text-rose-400 uppercase tracking-wide block text-[10px]">Things to avoid (Don'ts)</span>
                        <ul className="list-disc list-inside space-y-2 text-slate-300">
                          {advice.clinical_guidelines.donts.map((item, idx) => (
                            <li key={idx} className="marker:text-rose-400">{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Curated shopping Recommendations Store */}
                  <div className="glass-panel p-6 rounded-2xl space-y-5">
                    <h3 className="text-md font-semibold text-slate-200 flex items-center gap-2 border-b border-brand-border pb-3">
                      <ShoppingBag className="h-5 w-5 text-sky-400" />
                      Maternal Store: Curated Product Recommendations
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {advice.recommended_products.map((prod, idx) => (
                        <div 
                          key={idx} 
                          className="p-4 rounded-xl bg-slate-900/60 border border-brand-border hover:border-sky-500/20 transition-all flex flex-col justify-between h-[160px]"
                        >
                          <div>
                            <span className="text-[9px] font-semibold text-sky-400 uppercase tracking-wider bg-sky-500/10 px-2 py-0.5 rounded-full inline-block">
                              {prod.category}
                            </span>
                            <h4 className="font-semibold text-slate-200 text-xs mt-2 line-clamp-2">{prod.name}</h4>
                          </div>
                          <div className="flex justify-between items-center mt-3 pt-2 border-t border-brand-border">
                            <span className="font-mono text-sm text-emerald-400 font-bold">{prod.price}</span>
                            <button 
                              onClick={() => alert(`Added ${prod.name} to cart (Simulated)!`)}
                              className="px-2.5 py-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-lg text-[10px] transition-colors"
                            >
                              Add to Cart
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="glass-panel p-12 text-center text-slate-500 rounded-2xl space-y-4">
                  <Heart className="h-12 w-12 mx-auto text-slate-700 animate-pulse" />
                  <h4 className="text-slate-400 font-semibold">Awaiting Medical Log Entry</h4>
                  <p className="text-xs max-w-sm mx-auto">Please select a patient and submit health indicators on the left panel to receive AI clinical guidance and curated shopping suggestions.</p>
                </div>
              )}

            </div>

          </div>
        ) : (
          <div className="glass-panel p-20 text-center text-slate-500 rounded-3xl space-y-4">
            <TrendingUp className="h-14 w-14 mx-auto text-slate-700" />
            <h3 className="text-slate-400 font-semibold text-lg">No Active Patient Profile Selected</h3>
            <p className="text-sm max-w-md mx-auto">To get started with prenatal care logs, fetal heart rate monitoring, and trimester shopping guides, choose a patient profile from the drop-down selector above.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
