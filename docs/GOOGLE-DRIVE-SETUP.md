# Personal Google Drive OAuth & Document Storage Setup Guide

This guide explains how the project owner provisions a dedicated Personal Google Account for Student Portal document uploads. Automated agents must **never** perform these owner-only Google Cloud / Cloudflare Secret steps.

---

## 1. Google Cloud Project & Drive API Setup (Owner-Only)

1. Sign in to [Google Cloud Console](https://console.cloud.google.com/) using a **dedicated project-only Personal Google Account** (recommended; 15 GB shared Drive/Gmail/Photos quota).
2. Create or select a Google Cloud project (e.g., `study-in-italy-drive`).
3. Enable **Google Drive API** (`drive.googleapis.com`).

## 2. OAuth Consent Screen & Publishing Warning

> [!WARNING]
> **7-Day Refresh Token Expiry in Testing Mode:** Google invalidates refresh tokens issued to an External OAuth app left in **Testing** mode after **7 days** when requesting scopes beyond basic profile/email (such as `drive.file`).  
> **Do not deploy to production** until the OAuth consent screen has been moved to **In production** (and any required Google verification is completed).

1. Configure **OAuth consent screen** -> **External** (for Personal Google Accounts).
2. Request only the minimal required scope:
   - `https://www.googleapis.com/auth/drive.file`
3. Create **OAuth client ID** -> **Web application**:
   - Authorized redirect URI (production): `https://it.alii.uk/api/portal/admin/google-drive/oauth/callback`
   - Authorized redirect URI (local): `http://localhost:4173/api/portal/admin/google-drive/oauth/callback`

## 3. Private Root Folder Setup

1. In the connected Personal Google Drive (`My Drive`), create one private folder (e.g., `StudyInItaly-StudentDocs-Private`).
2. Keep the folder **Private** (never enable `Anyone with the link`).
3. Copy its Folder ID from the URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`).

## 4. Required Cloudflare Worker Secrets

Provision these four secrets via `wrangler secret put <NAME>` (or `.dev.vars` locally — **never** commit values to Git):

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REFRESH_TOKEN`
- `GOOGLE_DRIVE_ROOT_FOLDER_ID`

*(A Worker cannot write its own Cloudflare Secrets from an OAuth callback. Obtain the offline `refresh_token` during initial owner consent and store it via `wrangler secret put GOOGLE_REFRESH_TOKEN`.)*

## 5. Verifying & Recovering Revoked Consent

- **Verify:** Upload a synthetic test PDF from `/student`, confirm it appears inside `student-<id>/` under the private root folder in Google Drive, and confirm Staff preview works in Admin Portal (`/api/portal/admin/students/<id>/documents/<docId>/content`).
- **Recover from revoked/expired token:** Re-run OAuth authorization with `?consent=1` (`prompt=consent`), obtain the new `refresh_token`, and update `GOOGLE_REFRESH_TOKEN` via `wrangler secret put GOOGLE_REFRESH_TOKEN`.
