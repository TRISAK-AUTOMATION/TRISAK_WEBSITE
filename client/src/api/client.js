const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
const ADMIN_TOKEN_KEY = "trisak-admin-token";

// XHR (not fetch) so onprogress can report upload percentage.
function xhrUpload(method, path, formData, { onProgress } = {}) {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `${API_URL}${path}`);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let body = {};
      try {
        body = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        // non-JSON response body — fall through with the status code below
      }
      if (xhr.status === 401) {
        handleUnauthorized();
        return reject(new Error("Session expired — signing you out."));
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(body);
      reject(new Error(body.error || `Request failed: ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("Network error — please check your connection and try again."));
    xhr.send(formData);
  });
}

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    // Never let the browser serve a cached response for API data — a GET
    // made right after a POST/PATCH must always hit the network, or a
    // freshly-created record can appear to be missing.
    cache: "no-store",
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

// Session tokens live only in the server's memory (see README) — a server
// restart invalidates every token. When that happens, clear the stale
// token and bounce to the login screen instead of leaving the admin UI
// stuck showing a raw "Unauthorized" error.
function handleUnauthorized() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  const { pathname } = window.location;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    window.location.href = "/admin/login";
  }
}

async function authRequest(path, options = {}) {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  const res = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      Authorization: token ? `Bearer ${token}` : "",
    },
  });
  if (res.status === 401) {
    handleUnauthorized();
    throw new Error("Session expired — signing you out.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

function qs(params = {}) {
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );
  const s = new URLSearchParams(clean).toString();
  return s ? `?${s}` : "";
}

// Downloads an authenticated file via a blob (a plain <a href> can't attach
// the Authorization header).
async function downloadAdminFile(path, fallbackName) {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: token ? `Bearer ${token}` : "" },
  });
  if (res.status === 401) {
    handleUnauthorized();
    throw new Error("Session expired — signing you out.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Download failed: ${res.status}`);
  }
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const api = {
  // ---- public catalog ----
  getBrands: () => request("/brands"),
  getBrand: (brandSlug) => request(`/brands/${brandSlug}`),
  getCategoriesForBrand: (brandSlug) => request(`/brands/${brandSlug}/categories`),

  getCategories: () => request("/categories"),
  getCategoryTree: () => request("/categories/tree"),
  getCategory: (categorySlug) => request(`/categories/${categorySlug}`),
  getCategoryById: (id) => request(`/categories/id/${id}`),
  getCategoryChildren: (id, brandSlug) => request(`/categories/${id}/children${qs({ brand: brandSlug })}`),
  getCategoryBreadcrumb: (id) => request(`/categories/${id}/breadcrumb`),

  getSeriesList: (params = {}) => request(`/series${qs(params)}`),
  getSeries: (brandSlug, categorySlug, seriesSlug) =>
    request(`/series/${brandSlug}/${categorySlug}/${seriesSlug}`),

  getProducts: (params = {}) => request(`/products${qs(params)}`),
  getFeaturedProducts: () => request("/products/featured"),
  getProductBySlug: (slug) => request(`/products/detail/${slug}`),
  // Products guide: main series grouped by product type (server/src/controllers/guideController.js)
  getGuide: () => request("/guide"),
  getGuideSeries: (typeSlug, seriesSlug) =>
    request(`/guide/series/${encodeURIComponent(typeSlug)}/${encodeURIComponent(seriesSlug)}`),
  resolveGuidePath: (path) => request(`/guide/resolve?path=${encodeURIComponent(path)}`),

  getSolutions: () => request("/solutions"),
  getCustomers: () => request("/customers"),
  getIndustries: () => request("/industries"),
  getHomeContent: () => request("/home-content"),
  getAutomationPillars: () => request("/automation-pillars"),
  getSiteSettings: () => request("/site-settings"),
  getMenu: () => request("/menu"),
  getActivePopup: () => request("/popups/active"),
  getAboutContent: () => request("/about-content"),
  getAboutUsContent: () => request("/aboutus-content"),
  getProductsPageContent: () => request("/products-page-content"),
  getContactsPageContent: () => request("/contacts-page-content"),
  getCareerPageContent: () => request("/career-page-content"),
  getCareerJobs: () => request("/career-jobs"),
  // multipart (résumé file) — no JSON content-type, no admin token
  submitCareerApplication: async (formData) => {
    const res = await fetch(`${API_URL}/career-applications`, { method: "POST", body: formData, cache: "no-store" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(body.error || `Request failed: ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return body;
  },
  getFooterContent: () => request("/footer-content"),
  getAutomationSolutionContent: () => request("/automation-solution-content"),

  // Contact Us / Request a quote. With `file` (one optional attachment) the
  // form is sent as multipart/form-data — every payload field as a string plus
  // "attachment"; without it, plain JSON. Throws Error(server's `error` text).
  submitContact: async (payload, file) => {
    if (!file) return request("/contact", { method: "POST", body: JSON.stringify(payload) });
    const formData = new FormData();
    Object.entries(payload || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null) formData.append(key, String(value));
    });
    formData.append("attachment", file);
    const res = await fetch(`${API_URL}/contact`, { method: "POST", body: formData, cache: "no-store" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(body.error || `Request failed: ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return body;
  },

  // ---- admin ----
  // Sign in with a username (or email) + password. On failure the thrown
  // Error carries the server's `code` ("invalid" | "locked" | "disabled" …),
  // `remaining` attempts and `retryAfterMinutes` for the login page.
  adminLogin: async ({ username, password, remember }) => {
    const res = await fetch(`${API_URL}/admin/login`, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, remember }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(body.error || `Login failed: ${res.status}`);
      Object.assign(err, {
        // the server answered with its own message but no code (e.g. a 500):
        // still show that message — "cannot reach the server" is only for
        // when no answer came back at all (network / proxy failure)
        code: body.code || (body.error ? "server" : undefined),
        status: res.status,
        remaining: body.remaining,
        retryAfterMinutes: body.retryAfterMinutes,
      });
      throw err;
    }
    localStorage.setItem(ADMIN_TOKEN_KEY, body.token);
    return body;
  },
  adminMe: () => authRequest("/admin/me"),
  adminChangePassword: (currentPassword, newPassword) =>
    authRequest("/admin/me/password", { method: "PUT", body: JSON.stringify({ currentPassword, newPassword }) }),
  adminGetUsers: () => authRequest("/admin/users"),
  adminCreateUser: (payload) => authRequest("/admin/users", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateUser: (id, payload) =>
    authRequest(`/admin/users/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminDeleteUser: (id) => authRequest(`/admin/users/${id}`, { method: "DELETE" }),
  adminLogout: async () => {
    try {
      await authRequest("/admin/logout", { method: "POST" });
    } catch {
      // ignore — we're clearing the token either way
    } finally {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  },
  isAdminAuthenticated: () => Boolean(localStorage.getItem(ADMIN_TOKEN_KEY)),

  adminGetBrands: () => authRequest("/admin/brands"),
  adminGetBrand: (id) => authRequest(`/admin/brands/${id}`),
  adminCreateBrand: (payload) =>
    authRequest("/admin/brands", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateBrand: (id, payload) =>
    authRequest(`/admin/brands/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminToggleBrandStatus: (id, isActive) =>
    authRequest(`/admin/brands/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  adminReorderBrand: (id, direction) =>
    authRequest(`/admin/brands/${id}/reorder`, {
      method: "POST",
      body: JSON.stringify({ direction }),
    }),
  adminDeleteBrand: (id) => authRequest(`/admin/brands/${id}`, { method: "DELETE" }),

  // ---- automation solutions cards (Home page, managed from /admin/home) ----
  adminGetAutomationPillars: () => authRequest("/admin/automation-pillars"),
  adminCreateAutomationPillar: (payload) =>
    authRequest("/admin/automation-pillars", { method: "POST", body: JSON.stringify(payload) }),
  adminDeleteAutomationPillar: (id) => authRequest(`/admin/automation-pillars/${id}`, { method: "DELETE" }),
  adminUpdateAutomationPillar: (id, payload) =>
    authRequest(`/admin/automation-pillars/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminToggleAutomationPillarStatus: (id, isActive) =>
    authRequest(`/admin/automation-pillars/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  adminReorderAutomationPillar: (id, direction) =>
    authRequest(`/admin/automation-pillars/${id}/reorder`, {
      method: "POST",
      body: JSON.stringify({ direction }),
    }),

  // ---- industries (Home page Industries slider) ----
  adminGetIndustries: () => authRequest("/admin/industries"),
  adminGetIndustry: (id) => authRequest(`/admin/industries/${id}`),
  adminCreateIndustry: (payload) =>
    authRequest("/admin/industries", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateIndustry: (id, payload) =>
    authRequest(`/admin/industries/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminToggleIndustryStatus: (id, isActive) =>
    authRequest(`/admin/industries/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  adminReorderIndustry: (id, direction) =>
    authRequest(`/admin/industries/${id}/reorder`, {
      method: "POST",
      body: JSON.stringify({ direction }),
    }),
  adminDeleteIndustry: (id) => authRequest(`/admin/industries/${id}`, { method: "DELETE" }),

  adminGetCategories: () => authRequest("/admin/categories"),
  adminGetCategory: (id) => authRequest(`/admin/categories/${id}`),
  adminCreateCategory: (payload) =>
    authRequest("/admin/categories", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateCategory: (id, payload) =>
    authRequest(`/admin/categories/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminToggleCategoryStatus: (id, isActive) =>
    authRequest(`/admin/categories/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  adminReorderCategory: (id, direction) =>
    authRequest(`/admin/categories/${id}/reorder`, {
      method: "POST",
      body: JSON.stringify({ direction }),
    }),
  adminDeleteCategory: (id) => authRequest(`/admin/categories/${id}`, { method: "DELETE" }),

  adminGetSeriesList: () => authRequest("/admin/series"),
  adminGetSeries: (id) => authRequest(`/admin/series/${id}`),
  adminCreateSeries: (payload) =>
    authRequest("/admin/series", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateSeries: (id, payload) =>
    authRequest(`/admin/series/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminToggleSeriesStatus: (id, isActive) =>
    authRequest(`/admin/series/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  adminReorderSeries: (id, direction) =>
    authRequest(`/admin/series/${id}/reorder`, {
      method: "POST",
      body: JSON.stringify({ direction }),
    }),
  adminDeleteSeries: (id) => authRequest(`/admin/series/${id}`, { method: "DELETE" }),

  adminGetProducts: () => authRequest("/admin/products"),
  adminGetProduct: (id) => authRequest(`/admin/products/${id}`),  adminCreateProduct: (payload) =>
    authRequest("/admin/products", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateProduct: (id, payload) =>
    authRequest(`/admin/products/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminDeleteProduct: (id) => authRequest(`/admin/products/${id}`, { method: "DELETE" }),
  adminSetProductHasPage: (id, hasPage) =>
    authRequest(`/admin/products/${id}/page`, { method: "PUT", body: JSON.stringify({ hasPage }) }),

  // ---- product PDF documents ----
  getProductDocuments: (productId) => request(`/products/${productId}/documents`),
  adminUploadProductDocument: (productId, { file, title, documentType }, opts) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title);
    formData.append("documentType", documentType);
    return xhrUpload("POST", `/admin/products/${productId}/documents`, formData, opts);
  },
  adminReplaceProductDocument: (productId, documentId, { file, title, documentType }, opts) => {
    const formData = new FormData();
    if (file) formData.append("file", file);
    formData.append("title", title);
    formData.append("documentType", documentType);
    return xhrUpload("PUT", `/admin/products/${productId}/documents/${documentId}`, formData, opts);
  },
  adminDeleteProductDocument: (productId, documentId) =>
    authRequest(`/admin/products/${productId}/documents/${documentId}`, { method: "DELETE" }),

  // Excel export — downloads the file via a blob so the Authorization
  // header can be sent (a plain <a href> can't attach auth headers).
  adminExportProductsExcel: () => downloadAdminFile("/admin/products/export", "products-export.xlsx"),

  // Blank import template (headers in the same order as the export)
  adminDownloadProductImportTemplate: () =>
    downloadAdminFile("/admin/products/import-template", "products-import-template.xlsx"),

  // multipart upload — bypasses request()/authRequest() so fetch can set
  // its own multipart/form-data boundary instead of the JSON content type
  adminPreviewProductImport: async (file) => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_URL}/admin/products/import/parse`, {
      method: "POST",
      headers: { Authorization: token ? `Bearer ${token}` : "" },
      body: formData,
    });
    if (res.status === 401) {
      handleUnauthorized();
      throw new Error("Session expired — signing you out.");
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `Import preview failed: ${res.status}`);
    return body;
  },
  adminCommitProductImport: (rows) =>
    authRequest("/admin/products/import/commit", {
      method: "POST",
      body: JSON.stringify({ rows }),
    }),

  // ---- dashboard ----
  adminGetDashboard: () => authRequest("/admin/dashboard"),

  // ---- contact requests (submissions from the public Contact form) ----
  adminGetContactRequests: (params = {}) =>
    authRequest(`/admin/contact-requests${qs(params)}`),
  adminGetContactRequest: (id) => authRequest(`/admin/contact-requests/${id}`),
  adminUpdateContactRequestStatus: (id, status) =>
    authRequest(`/admin/contact-requests/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  adminDeleteContactRequest: (id) =>
    authRequest(`/admin/contact-requests/${id}`, { method: "DELETE" }),
  // Attachments are private: fetched with the admin token, returned as a Blob.
  adminDownloadContactAttachment: async (id) => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    const res = await fetch(`${API_URL}/admin/contact-requests/${id}/attachment`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    });
    if (res.status === 401) {
      handleUnauthorized();
      throw new Error("Session expired — signing you out.");
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `Request failed: ${res.status}`);
    }
    return res.blob();
  },

  adminUpdateHomeContent: (payload) =>
    authRequest("/admin/home-content", { method: "PUT", body: JSON.stringify(payload) }),
  adminUpdateSiteSettings: (payload) =>
    authRequest("/admin/site-settings", { method: "PUT", body: JSON.stringify(payload) }),

  adminGetMenuItems: (location) =>
    authRequest(`/admin/menu-items${location ? `?location=${location}` : ""}`),
  adminGetMenuItem: (id) => authRequest(`/admin/menu-items/${id}`),
  adminCreateMenuItem: (payload) =>
    authRequest("/admin/menu-items", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateMenuItem: (id, payload) =>
    authRequest(`/admin/menu-items/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminToggleMenuItemStatus: (id, isActive) =>
    authRequest(`/admin/menu-items/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  adminDeleteMenuItem: (id) => authRequest(`/admin/menu-items/${id}`, { method: "DELETE" }),
  adminReorderMenuItems: (location, orderedIds) =>
    authRequest("/admin/menu-items/reorder", {
      method: "PUT",
      body: JSON.stringify({ location, orderedIds }),
    }),

  adminGetPopupSettings: () => authRequest("/admin/popup"),
  adminUpdatePopupSettings: (payload) =>
    authRequest("/admin/popup", { method: "PUT", body: JSON.stringify(payload) }),

  // ---- About Us page sections (Timeline / Statistics / Organization) ----
  adminGetAboutUsItems: (section) => authRequest(`/admin/aboutus/${section}`),
  adminGetAboutUsItem: (section, id) => authRequest(`/admin/aboutus/${section}/${id}`),
  adminCreateAboutUsItem: (section, payload) =>
    authRequest(`/admin/aboutus/${section}`, { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateAboutUsItem: (section, id, payload) =>
    authRequest(`/admin/aboutus/${section}/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminToggleAboutUsItemStatus: (section, id, isActive) =>
    authRequest(`/admin/aboutus/${section}/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  adminReorderAboutUsItem: (section, id, direction) =>
    authRequest(`/admin/aboutus/${section}/${id}/reorder`, {
      method: "POST",
      body: JSON.stringify({ direction }),
    }),
  adminDeleteAboutUsItem: (section, id) =>
    authRequest(`/admin/aboutus/${section}/${id}`, { method: "DELETE" }),

  adminGetAboutContent: () => authRequest("/admin/about-content"),
  adminUpdateAboutContent: (payload) =>
    authRequest("/admin/about-content", { method: "PUT", body: JSON.stringify(payload) }),

  adminGetProductsPageContent: () => authRequest("/admin/products-page-content"),
  adminUpdateProductsPageContent: (payload) =>
    authRequest("/admin/products-page-content", { method: "PUT", body: JSON.stringify(payload) }),

  adminGetContactsPageContent: () => authRequest("/admin/contacts-page-content"),
  adminUpdateContactsPageContent: (payload) =>
    authRequest("/admin/contacts-page-content", { method: "PUT", body: JSON.stringify(payload) }),

  adminGetCareerJobs: () => authRequest("/admin/career-jobs"),
  adminCreateCareerJob: (payload) =>
    authRequest("/admin/career-jobs", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateCareerJob: (id, payload) =>
    authRequest(`/admin/career-jobs/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminDeleteCareerJob: (id) => authRequest(`/admin/career-jobs/${id}`, { method: "DELETE" }),
  adminReorderCareerJob: (id, direction) =>
    authRequest(`/admin/career-jobs/${id}/reorder`, { method: "POST", body: JSON.stringify({ direction }) }),

  adminGetCareerApplications: (params = {}) => authRequest(`/admin/career-applications${qs(params)}`),
  adminGetCareerApplication: (id) => authRequest(`/admin/career-applications/${id}`),
  adminUpdateCareerApplicationStatus: (id, status) =>
    authRequest(`/admin/career-applications/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  adminDeleteCareerApplication: (id) => authRequest(`/admin/career-applications/${id}`, { method: "DELETE" }),
  // Résumés are private: fetched with the admin token, returned as a Blob.
  adminDownloadCareerResume: async (id) => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    const res = await fetch(`${API_URL}/admin/career-applications/${id}/resume`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    });
    if (res.status === 401) {
      handleUnauthorized();
      throw new Error("Session expired — signing you out.");
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `Request failed: ${res.status}`);
    }
    return res.blob();
  },

  adminGetCareerPageContent: () => authRequest("/admin/career-page-content"),
  adminUpdateCareerPageContent: (payload) =>
    authRequest("/admin/career-page-content", { method: "PUT", body: JSON.stringify(payload) }),

  adminGetFooterContent: () => authRequest("/admin/footer-content"),
  adminUpdateFooterContent: (payload) =>
    authRequest("/admin/footer-content", { method: "PUT", body: JSON.stringify(payload) }),

  adminGetAutomationSolutionContent: () => authRequest("/admin/automation-solution-content"),
  adminUpdateWorkPageHero: (payload) =>
    authRequest("/admin/work-page-hero", { method: "PUT", body: JSON.stringify(payload) }),
  adminUpdateAutomationSolutionContent: (payload) =>
    authRequest("/admin/automation-solution-content", { method: "PUT", body: JSON.stringify(payload) }),

  adminGetSolutions: () => authRequest("/admin/solutions"),
  adminGetSolution: (id) => authRequest(`/admin/solutions/${id}`),
  adminCreateSolution: (payload) =>
    authRequest("/admin/solutions", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateSolution: (id, payload) =>
    authRequest(`/admin/solutions/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminDeleteSolution: (id) => authRequest(`/admin/solutions/${id}`, { method: "DELETE" }),
  adminUpdateSolutionDetail: (id, detail) =>
    authRequest(`/admin/solutions/${id}/detail`, { method: "PUT", body: JSON.stringify({ detail }) }),
  adminReorderSolution: (id, direction) =>
    authRequest(`/admin/solutions/${id}/reorder`, { method: "POST", body: JSON.stringify({ direction }) }),

  adminGetCustomers: () => authRequest("/admin/customers"),
  adminCreateCustomer: (payload) =>
    authRequest("/admin/customers", { method: "POST", body: JSON.stringify(payload) }),
  adminUpdateCustomer: (id, payload) =>
    authRequest(`/admin/customers/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adminReorderCustomer: (id, direction) =>
    authRequest(`/admin/customers/${id}/reorder`, {
      method: "POST",
      body: JSON.stringify({ direction }),
    }),
  adminDeleteCustomer: (id) => authRequest(`/admin/customers/${id}`, { method: "DELETE" }),

  // multipart upload — bypasses request()/authRequest() so fetch can set
  // its own multipart/form-data boundary instead of the JSON content type
  // size "hero": the server keeps up to 3840px instead of 2000px
  adminUploadImage: async (file, { size } = {}) => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    const formData = new FormData();
    formData.append("image", file);
    const res = await fetch(`${API_URL}/admin/upload${size ? `?size=${encodeURIComponent(size)}` : ""}`, {
      method: "POST",
      headers: { Authorization: token ? `Bearer ${token}` : "" },
      body: formData,
    });
    if (res.status === 401) {
      handleUnauthorized();
      throw new Error("Session expired — signing you out.");
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `Upload failed: ${res.status}`);
    }
    return res.json();
  },
};
