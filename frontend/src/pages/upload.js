import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { patientAPI, scanAPI } from "../utils/api";
import { 
  UserPlus, 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  Search,
  FileCheck2,
  List
} from "lucide-react";
import { useRouter } from "next/router";

export default function Upload() {
  const router = useRouter();
  
  // Patient Registration State
  const [patientId, setPatientId] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("male");
  const [patientStatus, setPatientStatus] = useState({ type: "", message: "" });
  
  // Scan Upload State
  const [targetPatientUuid, setTargetPatientUuid] = useState("");
  const [modality, setModality] = useState("xray");
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState({ type: "", message: "" });
  const [uploading, setUploading] = useState(false);

  // Registered Patients List
  const [patients, setPatients] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchPatients = () => {
    patientAPI.getAll()
      .then(setPatients)
      .catch(console.error);
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handlePatientSubmit = async (e) => {
    e.preventDefault();
    setPatientStatus({ type: "", message: "" });

    try {
      const newPatient = await patientAPI.create({
        patient_id: patientId,
        first_name: firstName,
        last_name: lastName,
        age: parseInt(age),
        gender
      });

      setPatientStatus({
        type: "success",
        message: `Patient ${newPatient.first_name} ${newPatient.last_name} registered successfully with ID ${newPatient.patient_id}`
      });

      // Clear form
      setPatientId("");
      setFirstName("");
      setLastName("");
      setAge("");
      setGender("male");
      
      // Refresh list and preset upload patient
      fetchPatients();
      setTargetPatientUuid(newPatient.patient_id);
    } catch (err) {
      setPatientStatus({ type: "error", message: err.message || "Failed to register patient" });
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleScanSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadStatus({ type: "error", message: "Please select an image file to upload." });
      return;
    }
    
    setUploadStatus({ type: "", message: "" });
    setUploading(true);

    const formData = new FormData();
    formData.append("modality", modality);
    formData.append("patient_uuid", targetPatientUuid);
    formData.append("file", selectedFile);

    try {
      const scan = await scanAPI.upload(formData);
      setUploadStatus({
        type: "success",
        message: `Scan successfully uploaded and queued for inference. Job ID: ${scan.id}`
      });
      setSelectedFile(null);
      // Wait slightly and redirect to scans list
      setTimeout(() => {
        router.push("/scans");
      }, 1500);
    } catch (err) {
      setUploadStatus({ type: "error", message: err.message || "Failed to upload scan" });
    } finally {
      setUploading(false);
    }
  };

  // Filter patients based on query
  const filteredPatients = patients.filter(p => 
    p.patient_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">Upload & Patient Registration</h1>
          <p className="text-slate-400 mt-1">Register new clinical profiles and submit medical image scans for deep learning inference.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Column 1: Patient Registration */}
          <div className="glass-panel p-6 rounded-2xl space-y-6">
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2 border-b border-brand-border pb-3">
              <UserPlus className="h-5 w-5 text-sky-400" />
              Register New Patient
            </h3>

            {patientStatus.type === "success" && (
              <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl text-sm">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{patientStatus.message}</span>
              </div>
            )}
            {patientStatus.type === "error" && (
              <div className="flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-sm">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{patientStatus.message}</span>
              </div>
            )}

            <form onSubmit={handlePatientSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Patient Reference ID</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. PAT-9831" 
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="glass-input block w-full px-4 py-3 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">First Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="John" 
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="glass-input block w-full px-4 py-3 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Last Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Doe" 
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="glass-input block w-full px-4 py-3 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Age (Years)</label>
                  <input 
                    type="number" 
                    required
                    placeholder="e.g. 45" 
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="glass-input block w-full px-4 py-3 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Gender</label>
                  <select 
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="glass-input block w-full px-4 py-3 rounded-xl text-sm"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <button 
                type="submit"
                className="w-full py-3 px-4 rounded-xl text-slate-950 font-semibold bg-gradient-to-r from-sky-400 to-indigo-400 hover:from-sky-350 hover:to-indigo-350 transition-colors"
              >
                Create Patient File
              </button>
            </form>
          </div>

          {/* Column 2: Upload Scan File */}
          <div className="glass-panel p-6 rounded-2xl space-y-6">
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2 border-b border-brand-border pb-3">
              <UploadCloud className="h-5 w-5 text-sky-400" />
              Upload Medical Scan
            </h3>

            {uploadStatus.type === "success" && (
              <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl text-sm">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{uploadStatus.message}</span>
              </div>
            )}
            {uploadStatus.type === "error" && (
              <div className="flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-sm">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{uploadStatus.message}</span>
              </div>
            )}

            <form onSubmit={handleScanSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Select Patient Profile</label>
                <select 
                  required
                  value={targetPatientUuid}
                  onChange={(e) => setTargetPatientUuid(e.target.value)}
                  className="glass-input block w-full px-4 py-3 rounded-xl text-sm"
                >
                  <option value="">-- Choose Patient ID --</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.patient_id}>
                      {p.patient_id} ({p.last_name}, {p.first_name})
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-400 mt-1 block">Patient must be registered first before upload.</span>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Scan Imaging Modality</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "xray", label: "Chest X-ray" },
                    { id: "mri", label: "Brain MRI" },
                    { id: "ultrasound", label: "Ultrasound" },
                    { id: "skin", label: "Skin Classification" }
                  ].map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setModality(item.id)}
                      className={`py-3 px-4 rounded-xl text-sm font-medium border transition-all ${modality === item.id ? "bg-sky-500/15 border-sky-500 text-sky-400" : "bg-slate-900/30 border-brand-border text-slate-400 hover:text-slate-200"}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Upload Scan Image</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed border-brand-border rounded-xl hover:border-sky-500/50 transition-colors relative cursor-pointer">
                  <div className="space-y-1 text-center">
                    <UploadCloud className="mx-auto h-12 w-12 text-slate-400 animate-pulse" />
                    <div className="flex text-sm text-slate-400">
                      <label htmlFor="file-upload" className="relative cursor-pointer rounded-md font-medium text-sky-400 hover:text-sky-350 focus-within:outline-none">
                        <span>Select image file</span>
                        <input 
                          id="file-upload" 
                          name="file-upload" 
                          type="file" 
                          accept="image/*"
                          onChange={handleFileChange}
                          className="sr-only" 
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-slate-500">PNG, JPG, JPEG up to 10MB</p>
                  </div>
                </div>
                {selectedFile && (
                  <div className="flex items-center gap-2 mt-3 text-sm text-sky-400 font-medium">
                    <FileCheck2 className="h-5 w-5 shrink-0" />
                    <span>Selected: {selectedFile.name} ({(selectedFile.size/1024).toFixed(1)} KB)</span>
                  </div>
                )}
              </div>

              <button 
                type="submit"
                disabled={uploading || !targetPatientUuid || !selectedFile}
                className="w-full py-3 px-4 rounded-xl text-slate-950 font-semibold bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-350 hover:to-emerald-350 transition-colors disabled:opacity-55 disabled:pointer-events-none"
              >
                {uploading ? (
                  <div className="h-5 w-5 mx-auto animate-spin rounded-full border-2 border-slate-950 border-t-transparent"></div>
                ) : (
                  "Submit Scan & Run Inference"
                )}
              </button>
            </form>
          </div>

        </div>

        {/* Patients Catalog Search */}
        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-brand-border pb-3">
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
              <List className="h-5 w-5 text-sky-400" />
              Registered Patients Catalog
            </h3>
            
            {/* Search Input */}
            <div className="relative w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="h-4 w-4" />
              </div>
              <input 
                type="text" 
                placeholder="Search patient name/ID..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="glass-input pl-9 block w-full py-1.5 px-3 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-brand-border text-sm text-left">
              <thead>
                <tr className="text-slate-400 font-medium">
                  <th className="py-3 px-4">Patient ID</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Age</th>
                  <th className="py-3 px-4">Gender</th>
                  <th className="py-3 px-4">Registered Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border text-slate-300">
                {filteredPatients.length > 0 ? (
                  filteredPatients.map(p => (
                    <tr key={p.id} className="hover:bg-slate-900/10">
                      <td className="py-3 px-4 font-mono font-semibold text-sky-400">{p.patient_id}</td>
                      <td className="py-3 px-4">{p.last_name}, {p.first_name}</td>
                      <td className="py-3 px-4">{p.age} years</td>
                      <td className="py-3 px-4 capitalize">{p.gender}</td>
                      <td className="py-3 px-4 text-slate-400 text-xs">{new Date(p.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-500">No patients match search query.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </Layout>
  );
}
