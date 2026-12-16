import client from './client';

// ── Auth ──────────────────────────────────────────────
export const login = (payload) => client.post('/auth/login', payload).then((r) => r.data);
export const logout = () => client.post('/auth/logout').then((r) => r.data);
export const getMe = () => client.get('/auth/me').then((r) => r.data);

// ── Dashboard ─────────────────────────────────────────
export const getDashboard = () => client.get('/admin/dashboard').then((r) => r.data);

// ── Listings ──────────────────────────────────────────
export const getListings = (params = {}) =>
  client.get('/admin/listings', { params }).then((r) => r.data);
export const approveListing = (id, body = {}) =>
  client.post(`/admin/listings/${id}/approve`, body).then((r) => r.data);
export const rejectListing = (id, body = {}) =>
  client.post(`/admin/listings/${id}/reject`, body).then((r) => r.data);
export const deleteListing = (id) =>
  client.delete(`/admin/listings/${id}`).then((r) => r.data);
export const updateListing = (id, body) =>
  client.patch(`/admin/listings/${id}`, body).then((r) => r.data);
export const getListing = (id) => client.get(`/listings/${id}`).then((r) => r.data);

// ── Payment proofs ────────────────────────────────────
export const getProofs = () => client.get('/admin/proofs').then((r) => r.data);
export const reviewProof = (id, body) =>
  client.post(`/admin/proofs/${id}/review`, body).then((r) => r.data);

// ── Users ─────────────────────────────────────────────
export const getUsers = (params = {}) =>
  client.get('/admin/users', { params }).then((r) => r.data);
export const setUserRole = (id, role) =>
  client.post(`/admin/users/${id}/role`, { role }).then((r) => r.data);
export const setIdentityStatus = (id, status, reason) =>
  client.post(`/admin/users/${id}/identity`, { status, reason }).then((r) => r.data);

// ── Identity verifications ────────────────────────────
export const getVerifications = () =>
  client.get('/admin/verifications').then((r) => r.data);

// ── Public listings (optional browse) ─────────────────
export const getPublicListings = (params = {}) =>
  client.get('/listings', { params }).then((r) => r.data);

// ── Health ────────────────────────────────────────────
export const healthCheck = () => client.get('/health').then((r) => r.data);

// ── Engagement (v5) ───────────────────────────────────
export const remindListing = (id) =>
  client.post(`/admin/listings/${id}/remind`).then((r) => r.data);
export const remindAllListings = () =>
  client.post('/admin/listings/remind').then((r) => r.data);
export const reopenListing = (id) =>
  client.post(`/admin/listings/${id}/reopen`).then((r) => r.data);

// ── Connections (contact requests) ─────────────────────
export const getConnections = (params = {}) =>
  client.get('/admin/connections', { params }).then((r) => r.data);
export const unlockConnection = (id, body = {}) =>
  client.post(`/admin/connections/${id}/unlock`, body).then((r) => r.data);
export const rejectConnection = (id, body = {}) =>
  client.post(`/admin/connections/${id}/reject`, body).then((r) => r.data);

// ── Full admin controls (backend parity) ──────────────
export const renewListing = (id, body = {}) =>
  client.post(`/admin/listings/${id}/renew`, body).then((r) => r.data);
export const unpublishListing = (id, body = {}) =>
  client.post(`/admin/listings/${id}/unpublish`, body).then((r) => r.data);
export const unlockOwnerEdit = (id) =>
  client.post(`/admin/listings/${id}/unlock-edit`).then((r) => r.data);
export const broadcastPush = (body) =>
  client.post('/admin/broadcast', body).then((r) => r.data);
export const markConnectionFailed = (id, body = {}) =>
  client.post(`/admin/connections/${id}/mark-failed`, body).then((r) => r.data);
export const deleteConnection = (id) =>
  client.delete(`/admin/connections/${id}`).then((r) => r.data);

// ── Pop-ups / Announcements (v7) ──────────────────────
export const listPopups = (params = {}) =>
  client.get('/admin/popups', { params }).then((r) => r.data);
export const getPopup = (id) =>
  client.get(`/admin/popups/${id}`).then((r) => r.data);
export const getPopupPreset = (type) =>
  client.get(`/admin/popups/presets/${type}`).then((r) => r.data);
export const createPopup = (body) =>
  client.post('/admin/popups', body).then((r) => r.data);
export const updatePopup = (id, body) =>
  client.patch(`/admin/popups/${id}`, body).then((r) => r.data);
export const activatePopup = (id) =>
  client.post(`/admin/popups/${id}/activate`).then((r) => r.data);
export const deactivatePopup = (id) =>
  client.post(`/admin/popups/${id}/deactivate`).then((r) => r.data);
export const deletePopup = (id) =>
  client.delete(`/admin/popups/${id}`).then((r) => r.data);
