# DocVault 🔐 - Cloud-Based Document Management System

DocVault is a modern, highly secure, and collaborative Cloud-Based Document Management System built for the web. It is designed to securely store, manage, version, and share sensitive documents using AES-256 encryption.

This project has been fully migrated to a serverless architecture designed for modern cloud hosting, utilizing a high-performance stack that ensures maximum reliability, horizontal scaling, and rapid access to files worldwide.

---

## 🌟 Key Features

*   **AES-256 Encryption**: All uploaded files are encrypted using military-grade Advanced Encryption Standard (AES) before they touch the storage. Meaning your data is completely secure from unauthorized access.
*   **Version Control**: Automatically keeps track of document history. Uploading a new version increments the version tag and logs the changes natively, allowing you to track file iterations.
*   **Real-Time Collaboration & Sharing**: Share documents instantly with other users via email with specific permission controls (`View`, `Edit`, `Admin`).
*   **Role-Based Access Control (RBAC)**: Enforces access restrictions. Admins have overarching control, while standard users can only manage their own or shared documents.
*   **Comprehensive Audit Logs**: Every action (Login, Upload, View, Download, Share, Delete, Version Update) is rigorously tracked in an immutable audit ledger, ensuring transparency.
*   **Rich Interactive UI**: Built with Next.js App Router for a snappy and seamless Single Page Application (SPA)-like experience. Features contextual menus, native browser document previewing, multi-tab modals, and dynamic searches.
*   **Serverless Ready**: Designed exclusively for edge networks and serverless platforms like Vercel. Database connection pooling is efficiently managed to prevent timeouts and overload.

---

## 🛠️ Technology Stack

**Frontend Framework:**
*   **Next.js (App Router)** & **React 19**
*   **CSS Modules** (Vanilla CSS for scalable and modular design with no heavy UI framework dependencies)

**Backend & Storage:**
*   **Neon PostgreSQL**: A serverless Postgres database handling all metadata, relational links, RBAC, and Audit events. Uses connection pooling natively.
*   **Supabase Storage**: Highly scalable remote object storage powering document hosting, integrated using the `@supabase/supabase-js` SDK.
*   **Node.js Serverless Functions**: Backing Next.js API Routes.

**Security & Utilities:**
*   `crypto-js` for AES-256 payload encryption.
*   `bcryptjs` for secure password hashing.
*   `jsonwebtoken` for stateless JWT-based authentication.

---

## 🚀 Quick Start (Local Development)

### Prerequisites
*   Node.js (v18 or higher)
*   A Neon Postgres Database URL
*   A Supabase Project with a created storage bucket named `documents`

### 1. Clone the repository
```bash
git clone https://github.com/your-username/docvault.git
cd docvault
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Environment Variables
Create a `.env.local` file in the root directory:
```env
# ----- Security Keys -----
JWT_SECRET=your_super_secret_jwt_key
ENCRYPTION_KEY=your_super_secret_32_character_encryption_key

# ----- Database (Neon Postgres) -----
DATABASE_URL=postgresql://user:password@endpoint-pooler.aws.neon.tech/neondb?sslmode=require

# ----- Supabase Storage -----
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_STORAGE_BUCKET=documents
```

### 4. Run the Application
Start the Next.js development server:
```bash
npm run dev
```
Navigate to `http://localhost:3000` to access the application.

---

## ☁️ Deployment (Vercel)

DocVault is built to be deployed on **Vercel** with zero-configuration:
1. Push your repository to GitHub.
2. Link the repository to your Vercel Account.
3. In the Vercel Dashboard, paste all the environment variables from your `.env.local` into the Vercel Environment Variables section.
4. Click **Deploy**.

The app handles automatic connection pooling to Postgres and directly streams encrypted objects to Supabase, eliminating the need for a local disk.

---

### Developed By
**Akhilesh Vyas**
*Internship Project*
