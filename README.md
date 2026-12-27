# Stock Pilot — Agentic AI Product & Inventory Management System

**Stock Pilot** is a full-stack, **Agentic AI–powered Product & Inventory Management System** built with **React.js** (web), **React Native / Expo** (mobile), **Node.js / Express**, and **Supabase (PostgreSQL)**. Beyond standard catalog, vendor, invoice, and stock tracking in INR (`₹`), it integrates an **Agentic AI Operations Assistant** (`gemini-3.5-flash-lite`) capable of reasoning over live database state, executing structured tool calls, transcribing **voice-to-text** commands, and enforcing **2-step user confirmation** before modifying inventory or billing records.

---

## 1. System & Agentic AI Architecture

```text
┌───────────────────────────┐       ┌────────────────────────────────────────┐       ┌──────────────────────────┐
│   React.js Web (5001)     │       │     Node.js / Express Backend (5000)   │       │  Supabase (PostgreSQL)   │
│  • Dashboard & Catalog    │◄─────►│  • /api/products, /categories,         │◄─────►│  • products & categories │
│  • Vendors + Live GPS Map │       │    /inventory, /vendors, /invoices     │       │  • stock_movements log   │
│  • Invoices & GST Print   │       │                                        │       │  • vendors & invoices    │
│  • AI Assistant Drawer    │       │  ┌──────────────────────────────────┐  │       │  • adjust_inventory_stock│
│    (Text + Voice Mic)     │       │  │     Agentic AI Layer (/api/agent)│  │       │    atomic RPC function   │
└───────────────────────────┘       │  │  • Gemini Tool-Calling Loop      │  │       └──────────────────────────┘
                                    │  │  • 6 Structured Supabase Tools   │  │
┌───────────────────────────┐       │  │  • Multer + Audio Transcription  │  │
│  React Native (Expo)      │◄─────►│  • 2-Step Confirmation Gate      │  │
│  • Mobile Dashboard & CRUD│       │  └──────────────────────────────────┘  │
└───────────────────────────┘       └────────────────────────────────────────┘
```

### How the Agentic AI Workflow Works
1. **User Input (Text or Voice):** A user types a request in the **Stock Pilot AI Assistant** drawer or taps the **Microphone** button (`MediaRecorder` API) to speak a command.
2. **Voice-to-Text (`POST /api/agent/voice`):** `multer` receives the audio buffer in Express and passes it to Gemini (`@google/genai`), which transcribes the spoken command (including Indian brand names and SKUs) into text.
3. **Structured Tool-Calling (`POST /api/agent/chat`):** The Express agent orchestration layer (`backend/services/agentService.js`) runs a multi-turn loop with **6 structured tools**:
   - **Read Tools (auto-executed):** `get_inventory_summary`, `search_products`, `get_vendors`, `get_invoices`.
   - **Write Tools (guarded):** `adjust_stock`, `create_invoice`.
4. **2-Step Confirmation Gate (`POST /api/agent/confirm`):** Whenever the AI proposes a write action (such as restocking low-stock items or creating an invoice), it pauses and renders an **Action Preview** card (`Approve & Apply` / `Cancel`) in the UI. Data in Supabase is modified only after explicit user approval.

### Folder Structure
```text
Product & Inventory Management Application/
├── backend/                   # Express REST API + Supabase + Agentic AI
│   ├── config/supabase.js     # Supabase client configuration
│   ├── routes/                # products, categories, inventory, vendors, invoices, agent
│   ├── services/agentService.js # Gemini tool-calling, voice transcription & confirmation store
│   ├── supabase/              # schema.sql, seed.sql, vendors.sql, invoices.sql
│   └── server.js              # Express entry point
├── react-web/                 # React.js + Vite + Tailwind CSS Web Console (port 5001)
└── react-native/              # React Native (Expo SDK 58) Mobile App
```

---

## 2. Important Features & Technologies Used

| Feature / Module | Key Capabilities | Technologies & Libraries Used |
| :--- | :--- | :--- |
| **Agentic AI Copilot** | Multi-step reasoning over live Supabase data, natural-language stock restocking, and invoice drafting with **2-step Action Preview** confirmation | `@google/genai` (`gemini-3.5-flash-lite`), Structured Function Calling, Express |
| **Voice-to-Text Commands** | Hands-free inventory & billing commands via microphone recording and AI audio transcription | Browser `MediaRecorder` API, `multer`, Gemini Multimodal Audio |
| **Dashboard & Analytics** | Live KPI cards (Estimated Stock Value in `₹`, Total Products, Inventory Units, Low Stock count) and 10-item visual product card grid | React.js (`useMemo`, `useEffect`), Tailwind CSS, Lucide React |
| **Product & Category CRUD** | Search by name/SKU, category filter, unique SKU & positive price validation, and device photo upload with `<canvas>` compression | React Router, Axios, HTML5 `<canvas>`, `expo-image-picker` |
| **Inventory Control** | Stock addition/reduction, atomic non-negative stock enforcement, and chronological Stock Movement History | PostgreSQL `adjust_inventory_stock` RPC (`FOR UPDATE` row lock) |
| **Vendors & Live GPS** | Shop name, vendor name, phone, address, image, embedded **Google Map** directions, **Live GPS** tracking, and **1–2 km** nearby filter | Browser Geolocation (`watchPosition`), Haversine distance, Google Maps Embed |
| **Invoices & GST Billing** | Multi-item customer billing, automatic GST calculation, printable A4 PDF layout, and automatic inventory deduction | React `window.print()` (`print:hidden`), Supabase `invoices` & `invoice_items` |
| **Mobile Application** | Mobile-first Dashboard, `FlatList` product catalog, Add/Edit forms, Categories, and Inventory management | React Native, Expo SDK 58, React Navigation (Tabs + Stack), Axios |

---

## 3. How to Install & Run

### Prerequisites
- **Node.js** v18+ and **npm**
- A **Supabase** project ([supabase.com](https://supabase.com))
- A **Gemini API Key** ([aistudio.google.com](https://aistudio.google.com))

### Step 1: Set Up Supabase Database
In your Supabase **SQL Editor**, run the scripts inside `backend/supabase/` in order:
1. [`backend/supabase/schema.sql`](backend/supabase/schema.sql) *(tables + atomic stock RPC)*
2. [`backend/supabase/seed.sql`](backend/supabase/seed.sql) *(Indian retail catalog in INR)*
3. [`backend/supabase/vendors.sql`](backend/supabase/vendors.sql) *(suppliers with GPS coordinates)*
4. [`backend/supabase/invoices.sql`](backend/supabase/invoices.sql) *(invoices & line items)*

*(Optional)* Create a public Storage bucket named `product-images` in Supabase Storage for uploaded photos.

### Step 2: Configure & Start the Backend (`backend/`)
Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-secret-key
GEMINI_API_KEY=your-gemini-api-key
```
Install dependencies and start the server:
```bash
cd backend
npm install
npm start
```
Runs at `http://localhost:5000/api`.

### Step 3: Start the React.js Web App (`react-web/`)
```bash
cd react-web
npm install
npm run dev
```
Open **`http://localhost:5001`** in your browser.

### Step 4: Start the React Native Mobile App (`react-native/`)
```bash
cd react-native
npm install
npm start
```
- **Android Emulator:** Press `a` (connects via `http://10.0.2.2:5000/api`).
- **Physical Phone (Expo Go):** Set `EXPO_PUBLIC_API_URL=http://<YOUR-PC-IP>:5000/api npm start`.
