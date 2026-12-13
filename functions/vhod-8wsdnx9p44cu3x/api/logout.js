import { PANEL, clearSessionCookie, redirect } from '../../../lib/admin-auth.js';
export const onRequest = () => redirect(PANEL + '/', { 'Set-Cookie': clearSessionCookie() });
