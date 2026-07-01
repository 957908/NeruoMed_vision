import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { scanAPI, getImageUrl } from "../utils/api";
import { 
  FileText, 
  Download, 
  Activity, 
  AlertCircle, 
  CheckCircle2, 
  Image as ImageIcon,
  X,
  Layers
} from "lucide-react";

export default function Scans() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedScan, setSelectedScan] = useState(null);
  
  // Interactive Grad-CAM state
  const [overlayOpacity, setOverlayOpacity] = useState(0.5);
  const [viewMode, setViewMode] = useState("side-by-side"); // "side-by-side", "overlay"

  const fetchScans = () => {
    scanAPI.getAll()
      .then(setScans)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchScans();
    // Poll for status updates if any scans are pending/processing
    const interval = setInterval(() => {
      if (scans.some(s => s.status === "pending" || s.status === "processing")) {
        fetchScans();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [scans]);

  const handleDownloadReport = async (scanId, e) => {
    e.stopPropagation();
    try {
      await scanAPI.downloadReport(scanId);
    } catch (err) {
      alert(err.message || "Failed to download clinical report.");
    }
  };

  const getStatusBadge = (status) => {
    const configs = {
      pending: "bg-amber-500/10 border-amber-500/20 text-amber-400",
      processing: "bg-sky-500/10 border-sky-500/20 text-sky-400 animate-pulse",
      completed: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
      failed: "bg-rose-500/10 border-rose-500/20 text-rose-400"
    };
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${configs[status] || ""}`}>
        {status.toUpperCase()}
      </span>
    );
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-100">Scan Inference Records</h1>
            <p className="text-slate-400 mt-1">Review diagnostic output pipelines, model metrics, and Grad-CAM activations.</p>
          </div>
          <button 
            onClick={() => { setLoading(true); fetchScans(); }}
            className="px-4 py-2 text-xs font-semibold text-sky-400 hover:text-sky-350 border border-sky-500/30 rounded-xl bg-sky-500/5 hover:bg-sky-500/10 self-start sm:self-auto"
          >
            Refresh Records
          </button>
        </div>

        {/* Catalog Table */}
        <div className="glass-panel p-6 rounded-2xl">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-400 border-t-transparent"></div>
            </div>
          ) : scans.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-brand-border text-sm text-left">
                <thead>
                  <tr className="text-slate-400 font-medium">
                    <th className="py-3 px-4">Scan ID</th>
                    <th className="py-3 px-4">Modality</th>
                    <th className="py-3 px-4">Clinical Status</th>
                    <th className="py-3 px-4">AI Prediction</th>
                    <th className="py-3 px-4">Confidence</th>
                    <th className="py-3 px-4">Uploaded</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-slate-300">
                  {scans.map(scan => (
                    <tr 
                      key={scan.id} 
                      onClick={() => scan.status === "completed" && setSelectedScan(scan)}
                      className={`hover:bg-slate-900/20 transition-colors ${scan.status === "completed" ? "cursor-pointer" : ""}`}
                    >
                      <td className="py-4 px-4 font-mono font-semibold text-slate-400">#SCN-{scan.id}</td>
                      <td className="py-4 px-4 capitalize font-medium">{scan.modality}</td>
                      <td className="py-4 px-4">{getStatusBadge(scan.status)}</td>
                      <td className="py-4 px-4 font-semibold text-slate-100">
                        {scan.prediction_class || <span className="text-slate-500">-</span>}
                      </td>
                      <td className="py-4 px-4 font-mono">
                        {scan.confidence_score ? `${(scan.confidence_score * 100).toFixed(1)}%` : <span className="text-slate-500">-</span>}
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-450">{new Date(scan.created_at).toLocaleDateString()}</td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex justify-end gap-2">
                          {scan.status === "completed" ? (
                            <>
                              <button 
                                onClick={(e) => { e.stopPropagation(); setSelectedScan(scan); }}
                                className="p-2 text-sky-400 hover:text-sky-350 rounded-lg hover:bg-sky-500/5 border border-sky-500/10"
                                title="Explain model results"
                              >
                                <Layers className="h-4 w-4" />
                              </button>
                              <button 
                                onClick={(e) => handleDownloadReport(scan.id, e)}
                                className="p-2 text-emerald-400 hover:text-emerald-350 rounded-lg hover:bg-emerald-500/5 border border-emerald-500/10"
                                title="Download Clinical Report"
                              >
                                <Download className="h-4 w-4" />
                              </button>
                            </>
                          ) : scan.status === "failed" ? (
                            <span className="text-rose-400 text-xs flex items-center gap-1 border border-rose-500/10 bg-rose-500/5 px-2.5 py-1 rounded-lg">
                              <AlertCircle className="h-3.5 w-3.5" /> Error
                            </span>
                          ) : (
                            <span className="text-slate-450 text-xs">Awaiting Worker...</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-16 space-y-4">
              <ImageIcon className="mx-auto h-12 w-12 text-slate-600" />
              <h3 className="text-slate-350 font-semibold text-lg">No scans submitted yet</h3>
              <p className="text-slate-500 text-sm max-w-sm mx-auto">Register a patient profile and upload a X-ray, MRI, or Ultrasound image to trigger deep learning predictions.</p>
            </div>
          )}
        </div>

        {/* Explainability Detail Modal */}
        {selectedScan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
            <div className="relative w-full max-w-5xl glass-panel rounded-3xl p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
              
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-brand-border pb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm text-sky-400 font-bold">#SCN-{selectedScan.id}</span>
                    <span className="text-xs uppercase tracking-widest text-slate-400 font-bold bg-slate-900 border border-brand-border px-3 py-0.5 rounded-full">{selectedScan.modality}</span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-100 mt-1">Diagnostic Explainability Dashboard</h3>
                </div>
                <button 
                  onClick={() => setSelectedScan(null)}
                  className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 rounded-full"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Grid content */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* 1. Visualizer Block (8 Cols) */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-slate-200 text-sm">Imaging & Activation Overlay</h4>
                    
                    {/* View Modes */}
                    <div className="flex rounded-lg bg-slate-900 p-0.5 border border-brand-border text-xs">
                      <button 
                        onClick={() => setViewMode("side-by-side")}
                        className={`px-3 py-1.5 rounded-md font-medium transition-colors ${viewMode === "side-by-side" ? "bg-sky-500/10 text-sky-400" : "text-slate-400 hover:text-slate-200"}`}
                      >
                        Side-by-Side
                      </button>
                      <button 
                        onClick={() => setViewMode("overlay")}
                        className={`px-3 py-1.5 rounded-md font-medium transition-colors ${viewMode === "overlay" ? "bg-sky-500/10 text-sky-400" : "text-slate-400 hover:text-slate-200"}`}
                      >
                        Adjustable Overlay
                      </button>
                    </div>
                  </div>

                  {viewMode === "side-by-side" ? (
                    /* Side by side display */
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-2xl overflow-hidden border border-brand-border bg-slate-900 flex flex-col">
                        <img 
                          src={getImageUrl(selectedScan.original_file_path)} 
                          alt="Original Medical Scan"
                          className="w-full aspect-square object-cover"
                        />
                        <div className="p-3 text-center bg-slate-950/60 border-t border-brand-border text-xs text-slate-400 font-medium">Original Scan</div>
                      </div>
                      <div className="rounded-2xl overflow-hidden border border-brand-border bg-slate-900 flex flex-col">
                        <img 
                          src={getImageUrl(selectedScan.heatmap_file_path)} 
                          alt="Grad-CAM Heatmap"
                          className="w-full aspect-square object-cover"
                        />
                        <div className="p-3 text-center bg-slate-950/60 border-t border-brand-border text-xs text-slate-400 font-medium">Grad-CAM Overlay</div>
                      </div>
                    </div>
                  ) : (
                    /* Double layered overlay with slider */
                    <div className="space-y-4">
                      <div className="relative aspect-square w-full rounded-2xl overflow-hidden border border-brand-border bg-slate-900">
                        {/* Original Image underneath */}
                        <img 
                          src={getImageUrl(selectedScan.original_file_path)} 
                          alt="Underlay scan"
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        {/* Heatmap overlay image */}
                        <img 
                          src={getImageUrl(selectedScan.heatmap_file_path)} 
                          alt="Overlay heatmap"
                          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-75"
                          style={{ opacity: 1 - overlayOpacity }}
                        />
                      </div>
                      {/* Opacity Control */}
                      <div className="flex items-center gap-4 bg-slate-900/60 border border-brand-border p-4 rounded-xl">
                        <span className="text-xs text-slate-400 font-medium shrink-0">Show Heatmap</span>
                        <input 
                          type="range" 
                          min="0" 
                          max="1" 
                          step="0.05"
                          value={overlayOpacity}
                          onChange={(e) => setOverlayOpacity(parseFloat(e.target.value))}
                          className="flex-1 accent-sky-400 cursor-pointer h-1 rounded-lg bg-slate-700"
                        />
                        <span className="text-xs text-slate-400 font-medium shrink-0">Show Scan</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Analysis Metrics Block (5 Cols) */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Model classification header */}
                  <div className="bg-slate-900/50 border border-brand-border rounded-2xl p-5 space-y-2">
                    <span className="text-xs uppercase tracking-wider text-slate-450 font-bold">Inference Output</span>
                    <h4 className="text-3xl font-extrabold text-gradient-teal">{selectedScan.prediction_class}</h4>
                    <p className="text-slate-350 text-sm">
                      Model completed evaluation with confidence probability of <b>{(selectedScan.confidence_score * 100).toFixed(1)}%</b>.
                    </p>
                  </div>

                  {/* Softmax list distribution */}
                  <div>
                    <h4 className="font-semibold text-slate-200 text-sm mb-3">Target Logit Distribution (Softmax)</h4>
                    <div className="space-y-3">
                      {Object.entries(selectedScan.predictions_raw || {}).sort((a,b)=>b[1]-a[1]).map(([label, val]) => {
                        const isPred = label === selectedScan.prediction_class;
                        return (
                          <div key={label} className="space-y-1.5">
                            <div className="flex justify-between text-xs font-semibold">
                              <span className={isPred ? "text-sky-400" : "text-slate-400"}>{label} {isPred ? "★" : ""}</span>
                              <span className="font-mono text-slate-300">{(val * 100).toFixed(1)}%</span>
                            </div>
                            <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                              <div 
                                className={`h-full rounded-full transition-all duration-300 ${isPred ? "bg-gradient-to-r from-sky-400 to-indigo-400" : "bg-slate-700"}`}
                                style={{ width: `${val * 100}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="pt-4 border-t border-brand-border flex gap-3">
                    <button 
                      onClick={() => handleDownloadReport(selectedScan.id, null)}
                      className="flex-1 flex justify-center items-center gap-2 py-3 px-4 rounded-xl text-slate-950 font-bold bg-gradient-to-r from-sky-400 to-teal-400 hover:from-sky-350 hover:to-teal-350 transition-colors"
                    >
                      <FileText className="h-5 w-5" /> Download clinical PDF report
                    </button>
                  </div>

                  {/* Disclaimer warning */}
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-350 p-4 rounded-xl text-xs space-y-1.5 leading-relaxed">
                    <span className="font-bold block text-[10px] uppercase tracking-wider text-rose-400">Important clinical safety notice</span>
                    This is an automated neural network prediction mapping. It has not been validated by clinical practitioners. Do not use for patient diagnosis or therapeutics.
                  </div>

                </div>

              </div>

            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}
