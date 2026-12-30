# Ghostly — Devinsol Admin Integration API Docs

Standardized REST API endpoints exposed under `/api/admin/*` for integration with the **Devinsol Admin Portal** via server-side proxy (`/api/admin-proxy/ghostly/[...path]`).

---

## 1. Environment Variables

Set these **server-only** variables in `.env.local` (and in Vercel Project Settings for production):

| Variable | Required | Description |
| :--- | :---: | :--- |
| `ADMIN_API_SECRET_KEY` | Yes | HS256 signing secret (64-char hex). |
| `ADMIN_JWT_TOKEN` | Yes | Pre-signed long-lived HS256 JWT (`role: "admin"`, `platform: "ghostly"`, `iss: "ghostly-admin-api"`). |
| `NEXT_PUBLIC_APP_URL` | Optional | Public URL returned in `health.liveUrl` (defaults to `VERCEL_PROJECT_PRODUCTION_URL` or `http://localhost:9002`). |

> Never add `NEXT_PUBLIC_` to `ADMIN_API_SECRET_KEY` or `ADMIN_JWT_TOKEN`.
>
> **Firestore Rules Note:** The current `/api/admin/*` handlers reuse the existing `firebase` Web SDK (`src/lib/firebase.ts`). Live testing returned `"Missing or insufficient permissions."` from Firestore because your Security Rules restrict unauthenticated server access (recommended). To enable full live admin reads/writes against locked Firestore rules, install `firebase-admin` and configure a Firebase Service Account (`FIREBASE_SERVICE_ACCOUNT_KEY` or `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` + `FIREBASE_PROJECT_ID`) in `.env.local` and Vercel.

---

## 2. Authentication & CORS

### Bearer JWT Authentication
Every `/api/admin/*` route requires:

```http
Authorization: Bearer <ADMIN_JWT_TOKEN>
```

Tokens are verified with:
1. Timing-safe exact comparison against `ADMIN_JWT_TOKEN`, or
2. HS256 signature + expiration + `role === "admin"` check using `ADMIN_API_SECRET_KEY`.

Missing, invalid, or expired tokens return **`401 Unauthorized`**:

```json
{ "error": "Unauthorized: Invalid or missing Bearer token" }
```

### CORS
All routes support `OPTIONS` preflight returning **`204 No Content`** with:
- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type, Authorization`

### Error Format
All errors return JSON with appropriate HTTP status codes (`400`, `401`, `404`, `500`):

```json
{ "error": "Human-readable error", "message": "Optional detail" }
```

---

## 3. Endpoint Reference

| Method | Endpoint | Description | Query Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/health` | System health & real-time Firestore telemetry | — |
| `GET` | `/api/admin/users` | List Ghostly users | `search` / `q`, `status`, `page`, `limit` |
| `GET` | `/api/admin/users/:id` | Get a single user profile | — |
| `PATCH` | `/api/admin/users/:id` | Update user status / profile fields | — |
| `DELETE` | `/api/admin/users/:id` | Delete a user profile doc from Firestore | — |
| `GET` | `/api/admin/items` | List conversations (`chats`) | `search` / `q`, `status`, `category`, `page`, `limit` |
| `POST` | `/api/admin/items` | Create a direct conversation between 2 user IDs | — |
| `GET` | `/api/admin/items/claims` | Returns `[]` (not applicable to Ghostly) | — |
| `GET` | `/api/admin/items/:id` | Get a conversation + `messageCount` | — |
| `PATCH` | `/api/admin/items/:id` | Update conversation moderation status / title | — |
| `DELETE` | `/api/admin/items/:id` | Delete a conversation & all its messages | — |
| `POST` | `/api/admin/items/:id/approve` | Set conversation status to `"Approved"` | — |
| `POST` | `/api/admin/items/:id/reject` | Set conversation status to `"Rejected"` | — |

### Not Applicable in Ghostly
- **`/api/admin/subscriptions`** — Ghostly is a free anonymous chat app with no subscription/billing collections.
- **`/api/admin/companies`** — Ghostly has no organizations, tenants, or B2B API key collections.
- **`/api/admin/items/claims`** — Implemented as a stub returning `[]`.

---

## 4. Schemas & Examples

### `GET /api/admin/health`
Response (`200 OK`):
```json
{
  "appName": "Ghostly",
  "status": "healthy",
  "liveUrl": "http://localhost:9002",
  "dbConnected": true,
  "metrics": {
    "totalUsers": 12,
    "onlineUsers": 2,
    "activeSubscriptions": 0,
    "pendingApprovals": 0,
    "totalBusinesses": 0,
    "totalItems": 8,
    "suspendedUsers": 0,
    "flaggedConversations": 0,
    "blockedRelationships": 1
  },
  "timestamp": "2026-12-30T12:48:00.000Z"
}
```

### `GET /api/admin/users`
Response (`200 OK`):
```json
[
  {
    "id": "uid_abc123",
    "platformId": "ghostly",
    "name": "Alex Rivera",
    "email": "alex_r@ghostly.app",
    "role": "Free User",
    "companyName": "@alex_r",
    "status": "Active",
    "registeredDate": "2026-12-28",
    "lastLogin": "Active now",
    "username": "alex_r",
    "statusMessage": "Hey there! I am using Ghostly.",
    "blockedCount": 0
  }
]
```

### `PATCH /api/admin/users/:id`
Request body:
```json
{ "status": "Suspended" }
```
Allowed `status` values: `"Active" | "Pending Approval" | "Rejected" | "Suspended"`.
Optional updatable fields: `name`, `email`, `role` (`"Admin" | "Manager" | "Member" | "Free User"`), `statusMessage`.

### `DELETE /api/admin/users/:id`
Response (`200 OK`):
```json
{
  "message": "User deleted successfully",
  "id": "uid_abc123"
}
```

> Note: Deleting a user removes their Firestore `users/{id}` profile document. Removing the corresponding Firebase Auth account requires Firebase Admin SDK credentials if configured later.

### `GET /api/admin/items` (Conversations)
Response (`200 OK`):
```json
[
  {
    "id": "uidA_uidB",
    "platformId": "ghostly",
    "title": "Alex Rivera (@alex_r) ↔ Maya Lin (@maya_lin)",
    "name": "Alex Rivera (@alex_r) ↔ Maya Lin (@maya_lin)",
    "code": "UIDA_UIDB",
    "category": "conversation",
    "description": "Latest message preview text",
    "link": "/chat/uidA_uidB",
    "status": "Approved",
    "companyName": "alex_r, maya_lin",
    "createdAt": "2026-12-28T02:30:00.000Z",
    "updatedAt": "2026-12-28T02:45:00.000Z",
    "participants": ["uidA", "uidB"]
  }
]
```

### `POST /api/admin/items/:id/reject`
Request body (optional):
```json
{ "reason": "Spam or policy violation" }
```

---

## 5. Quick `curl` & `fetch` Examples

```bash
# Health check
curl -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
  http://localhost:9002/api/admin/health

# Search users
curl -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
  "http://localhost:9002/api/admin/users?search=alex&status=Active"

# Suspend a user
curl -X PATCH \
  -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"status":"Suspended"}' \
  http://localhost:9002/api/admin/users/<USER_ID>

# Reject / flag a conversation
curl -X POST \
  -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"reason":"Reported spam"}' \
  http://localhost:9002/api/admin/items/<CHAT_ID>/reject
```

```ts
const res = await fetch('http://localhost:9002/api/admin/health', {
  headers: {
    Authorization: `Bearer ${process.env.GHOSTLY_ADMIN_JWT_TOKEN}`,
  },
});
const data = await res.json();
```
