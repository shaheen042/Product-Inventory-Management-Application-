# Stock Pilot

A full-stack **Product & Inventory Management Application** built with **React.js** (web), **React Native / Expo** (mobile), and a shared **Node.js / Express + Supabase (PostgreSQL)** backend. It enables warehouse and retail teams to manage product catalogs, organize categories, monitor low-stock alerts, and track real-time stock additions and reductions with full movement history across both web and mobile platforms.

---

## 1. Project Architecture

The workspace is split into three independent packages that share a single REST API contract:

```text
Product & Inventory Management Application/
├── backend/                   # Express REST API + Supabase (PostgreSQL & Storage)
│   ├── config/supabase.js     # Supabase client configuration
│   ├── routes/                # Modular routes (products, categories, inventory)
│   ├── supabase/              # schema.sql (tables + RPC) & seed.sql (initial catalog)
│   ├── utils/helpers.js       # Row mappers, ID generation & Storage image uploads
│   └── server.js              # Express entry point
│
├── react-web/                 # React.js Web Application (Vite + Tailwind CSS)
│   └── src/
│       ├── components/        # Reusable UI (DataTable, StatCard, StatusBadge, ConfirmModal, etc.)
│       ├── pages/             # Dashboard, ProductList, ProductForm, ProductDetails, Categories, Inventory
│       ├── layouts/           # Responsive sidebar & mobile drawer layout
│       ├── services/          # Axios client and resource service functions
│       ├── hooks/             # Custom hooks (useProducts, useCategories, useDebounce)
│       ├── context/           # ToastContext for global notifications
│       └── utils/             # INR currency formatters and form validators
│
└── react-native/              # React Native Mobile Application (Expo SDK 58)
    └── src/
        ├── components/        # ProductCard, ProductFormBody, StatCard, StatusBadge, AppInput, AppButton
        ├── screens/           # Dashboard, ProductList, ProductDetails, Add/EditProduct, Categories, Inventory
        ├── navigation/        # Bottom Tab + Native Stack navigators
        ├── services/          # Axios client and resource service functions
        ├── hooks/             # useApiResource hook with pull-to-refresh & loading/error states
        └── utils/             # Theme tokens, INR formatters, and validators
```

**Design Highlights**
- **Separation of concerns**: UI components stay stateless where possible; API calls live in `services/`, shared fetching logic in `hooks/`, and validation/formatting in `utils/`.
- **Validation on both client and server**: Required fields, unique SKU enforcement, positive pricing, non-negative stock quantities, and category-in-use protection before deletion.
- **Direct dashboard entry**: Opens directly to the Dashboard with live KPI summaries, recent products, and low-stock alerts.

---

## 2. Installation & Execution

### Prerequisites
- **Node.js** v18+ and **npm**
- **Expo Go** app on Android/iOS (or Android Studio Emulator) for mobile testing

### 1. Configure Supabase & Start the Backend
1. Create a Supabase project, open **SQL Editor**, and run [`backend/supabase/schema.sql`](backend/supabase/schema.sql) followed by [`backend/supabase/seed.sql`](backend/supabase/seed.sql).
2. Create `backend/.env` from `backend/.env.example` and add your `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. Install and start the backend:
```bash
cd backend
npm install
npm start
```
Runs at `http://localhost:5000/api` (binds `0.0.0.0:5000`).

### 2. Start the React.js Web Application
```bash
cd react-web
npm install
npm run dev
```
Open **`http://localhost:5001`** in your browser. Vite proxies `/api/*` requests to `http://localhost:5000`.

To create a production build:
```bash
cd react-web
npm run build
```

### 3. Start the React Native Mobile Application
```bash
cd react-native
npm install
npm start
```
- **Android Emulator**: Press `a` in the Expo terminal. The app automatically uses `http://10.0.2.2:5000/api`.
- **iOS Simulator**: Press `i` in the Expo terminal (`http://localhost:5000/api`).
- **Physical Device (Expo Go)**: Set `EXPO_PUBLIC_API_URL` to your machine's LAN IP or tunnel URL before starting Expo:
  ```bash
  EXPO_PUBLIC_API_URL=http://<YOUR-PC-IP>:5000/api npm start
  ```

---

## 3. API Documentation & Supabase Configuration

The Express backend is configured in [`backend/server.js`](backend/server.js) and connects to **Supabase PostgreSQL** via [`backend/config/supabase.js`](backend/config/supabase.js).

- **Base URL**: `http://localhost:5000/api`
- **Port**: Configurable via `PORT` environment variable (defaults to `5000`)
- **Low-stock threshold**: `10` units (`LOW_STOCK_THRESHOLD`)
- **JSON body limit**: `25mb` (supports base64 product photo uploads)

### Endpoints

#### Health
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server status and timestamp |

#### Products
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/products` | List all products (supports `?search=` and `?categoryId=`) |
| `GET` | `/api/products/:id` | Get single product details |
| `POST` | `/api/products` | Create product (auto-generates `PRD-XXXX` ID) |
| `PUT` | `/api/products/:id` | Update an existing product |
| `DELETE` | `/api/products/:id` | Delete a product |

**Product Validation Rules:**
- `name` and `sku` are required (`sku` must be unique, case-insensitive).
- `price` must be greater than `0`.
- `quantity` cannot be negative.
- `categoryId` must reference an existing category.

#### Categories
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/categories` | List all categories (supports `?search=`) |
| `POST` | `/api/categories` | Create a new category |
| `PUT` | `/api/categories/:id` | Update category and sync `categoryName` on products |
| `DELETE` | `/api/categories/:id` | Delete category (blocked with `409` if assigned to products) |

#### Inventory
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/inventory` | Returns inventory summary, low-stock products, stock movement history, and products |
| `POST` | `/api/inventory/adjust` | Adjust stock (`type`: `"ADD"` or `"REDUCE"`, `quantity`: positive integer, `reason`: string) |

**Sample `POST /api/inventory/adjust` Payload:**
```json
{
  "productId": "PRD-1001",
  "type": "ADD",
  "quantity": 10,
  "reason": "Restock from Distributor #IN-412"
}
```
If a `REDUCE` adjustment would make stock negative, the API responds with `400 Bad Request`.

