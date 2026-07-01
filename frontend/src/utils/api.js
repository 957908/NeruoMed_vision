const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

function getHeaders(isMultipart = false) {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers = {};
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  if (!isMultipart) {
    headers["Content-Type"] = "application/json";
  }
  
  return headers;
}

export async function apiRequest(endpoint, method = "GET", body = null, isMultipart = false) {
  const url = `${BASE_URL}${endpoint}`;
  const options = {
    method,
    headers: getHeaders(isMultipart)
  };

  if (body) {
    options.body = isMultipart ? body : JSON.stringify(body);
  }

  const response = await fetch(url, options);

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      window.location.href = "/login";
    }
    throw new Error("Session expired. Please login again.");
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "Something went wrong");
  }

  // Handle PDF file stream downloads
  if (response.headers.get("content-type") === "application/pdf") {
    return response.blob();
  }

  return response.json();
}

export const authAPI = {
  login: async (username, password) => {
    const params = new URLSearchParams();
    params.append("username", username);
    params.append("password", password);
    
    const data = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params
    });

    if (!data.ok) {
      const err = await data.json().catch(() => ({}));
      throw new Error(err.detail || "Invalid login credentials");
    }

    const json = await data.json();
    localStorage.setItem("token", json.access_token);
    localStorage.setItem("role", json.role);
    return json;
  },
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    window.location.href = "/login";
  },
  getCurrentUser: () => apiRequest("/auth/me")
};

export const patientAPI = {
  create: (patientData) => apiRequest("/patients/", "POST", patientData),
  getAll: () => apiRequest("/patients/"),
  getById: (id) => apiRequest(`/patients/${id}`)
};

export const scanAPI = {
  upload: (formData) => apiRequest("/scans/upload", "POST", formData, true),
  getAll: () => apiRequest("/scans/"),
  getById: (id) => apiRequest(`/scans/${id}`),
  downloadReport: async (scanId) => {
    const blob = await apiRequest(`/reports/${scanId}/download`);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Report_Scan_${scanId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
  }
};

export const analyticsAPI = {
  getDashboardStats: () => apiRequest("/analytics/dashboard-stats")
};

export const maternalAPI = {
  createLog: (logData) => apiRequest("/maternal-care/", "POST", logData),
  getLogsByPatient: (patientId) => apiRequest(`/maternal-care/patient/${patientId}`),
  getAdvice: (logId) => apiRequest(`/maternal-care/advice/${logId}`)
};

export const billingAPI = {
  getPlans: () => apiRequest("/billing/plans"),
  createInvoice: (invoiceData) => apiRequest("/billing/invoice", "POST", invoiceData),
  payInvoice: (invoiceId, paymentMethod) => apiRequest(`/billing/invoice/${invoiceId}/pay?payment_method=${paymentMethod}`, "POST"),
  getHistory: () => apiRequest("/billing/history")
};

export function getImageUrl(filePath) {
  if (!filePath) return "";
  // filepath is usually D:\kadam\uploads\file.png or similar
  const filename = filePath.split(/[/\\]/).pop();
  return `http://localhost:8000/uploads/${filename}`;
}
