# Trip Planner Deployment Guide (Vercel)

This application has been optimized to deploy seamlessly on Vercel. 
- The **Backend (Express)** is configured to run as a Vercel Serverless Function (via `server/vercel.json` and serverless connection caching).
- The **Frontend (Vite)** builds automatically to the static `dist/` directory.

Follow these simple steps to deploy:

---

## 1. Deploy the Backend (Server)

1. Sign in to your [Vercel Dashboard](https://vercel.com).
2. Click **Add New** > **Project** and select/import this repository.
3. In the project setup page, configure the following settings:
   - **Project Name:** `trip-planner-backend` (or similar)
   - **Root Directory:** select and edit to `server`
   - **Framework Preset:** select **Other** (Vercel will auto-detect Node.js serverless configuration)
4. Open the **Environment Variables** section and add:
   - `MONGO_URI`: Your MongoDB connection string (e.g., MongoDB Atlas string `mongodb+srv://...`).
     *Note: Since Vercel is in the cloud, you must use a hosted MongoDB service like MongoDB Atlas instead of `mongodb://127.0.0.1:27017`.*
   - `JWT_SECRET`: A secure random password string (e.g., `my-super-secret-key-123`).
   - `JWT_EXPIRES_IN`: `7d`
   - `SEED_ON_START`: `false`
5. Click **Deploy**.
6. Once deployed, copy your backend URL (e.g., `https://trip-planner-backend.vercel.app`).

---

## 2. Deploy the Frontend (Client)

1. Go back to your [Vercel Dashboard](https://vercel.com).
2. Click **Add New** > **Project** and import this repository again.
3. In the project setup page, configure the following settings:
   - **Project Name:** `trip-planner` (your main client site)
   - **Root Directory:** select and edit to `client`
   - **Framework Preset:** select **Vite** (Vercel will auto-detect build command `npm run build` and output directory `dist`)
4. Open the **Environment Variables** section and add:
   - `VITE_API_URL`: Paste your deployed Backend URL (e.g., `https://trip-planner-backend.vercel.app` — **without** a trailing slash `/`).
5. Click **Deploy**.
6. Once built, click on the URL Vercel gives you (e.g. `https://trip-planner.vercel.app`) to access your live portal!

---

## Technical Enhancements We Made for Vercel:
- **CORS bypass:** Configured `cors()` to accept `*` (all origins) so the frontend can securely call backend API endpoints across Vercel subdomains.
- **Serverless DB connection caching:** Added automatic Mongoose connection caching in `server/index.js` to ensure the serverless functions connect on demand and reuse database links across hot-starts.
- **Vercel routing configurations:** Created `server/vercel.json` to route all serverless function requests back into your main Express router.
