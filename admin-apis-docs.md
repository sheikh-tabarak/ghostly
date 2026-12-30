# Ghostly — Devinsol Admin Integration API Docs (v2 Schema-Driven)

Purpose-built Admin REST APIs for **Ghostly** (anonymous real-time chat), designed to drive **Devinsol Admin** (`t:/Bussiness/devinsol/products/admin`) via the secure server-side proxy (`/api/admin-proxy/ghostly/[...path]`).

---

## 1. Discovered Database Schema Inventory

Ghostly uses **Firebase Firestore** (Firebase Auth stores passwords separately; no password hashes exist in Firestore):

| Collection / Path | Key Safe Fields | Relationships | Admin Purpose |
| :--- | :--- | :--- | :--- |
| `users/{uid}` | `uid`, `name`, `username`, `usernameLower?`, `email` (synthetic `<username>@ghostly.app`), `avatar?`, `statusMessage?`, `blockedUsers: string[]`, `createdAt`, `lastSeen?`, `status?`, `role?`, `suspensionReason?` | Referenced by `chats.participants[]` & `messages.senderId` | View presence (online/offline), suspend/unsuspend, edit, delete |
| `chats/{chatId}` | `participants: string[]`, `participantInfo`, `typingStatus`, `lastMessageText`, `lastMessageTimestamp`, `lastMessageSenderId`, `createdAt`, `updatedAt`, `status?`, `title?`, `rejectionReason?` | ID = sorted `${uid1}_${uid2}`; parent of `messages` | Moderation queue (approve/flag/reject), inspect details, cascade delete |
| `chats/{chatId}/messages/{messageId}` | `senderId`, `senderName`, `text`, `timestamp`, `status` (`sent \| read`), `reactions?`, `replyTo?`, `edited?`, `deleted?` | Subcollection under `chats/{chatId}` (`collectionGroup('messages')`) | Cross-chat content moderation, soft-delete/restore, permanent delete |
| `blocks` *(derived view)* | `id` (`${blockerUid}__${blockedUid}`), `blockerId`, `blockerName`, `blockerUsername`, `blockedId`, `blockedName`, `blockedUsername` | Derived from `users/{uid}.blockedUsers[]` | Inspect active block edges & remove blocks |

**Not present in Ghostly:** No `subscriptions`, `companies`/`tenants`, `payments`, `invoices`, `pageviews`, or `analytics` collections.

---

## 2. Environment Variables (Server-Only)

Configure these in `.env.local` locally and in **Vercel Project Settings → Environment Variables** in production:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `ADMIN_API_SECRET_KEY` | Yes | 64-char hex HS256 signing secret |
| `ADMIN_JWT_TOKEN` | Yes | Signed 10-year HS256 JWT (`role: "admin"`, `platform: "ghostly"`, `iss: "ghostly-admin-api"`) |
| `NEXT_PUBLIC_APP_URL` | Recommended | Live production URL returned by `/health` and `/manifest` (falls back to `VERCEL_PROJECT_PRODUCTION_URL`, then `http://localhost:9002`) |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Recommended | Full Firebase Service Account JSON string (bypasses Firestore Security Rules via `firebase-admin`) |
| `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` | Alternative | Individual service account fields instead of `FIREBASE_SERVICE_ACCOUNT_KEY` |

> Never add `NEXT_PUBLIC_` to secrets, tokens, or Firebase Admin credentials.

---

## 3. Authentication & CORS

- **Header:** `Authorization: Bearer <ADMIN_JWT_TOKEN>`
- Verified timing-safely against `ADMIN_JWT_TOKEN`, or via HS256 signature + expiration + `role === "admin"` using `ADMIN_API_SECRET_KEY`.
- Unauthorized response (`401`): `{ "error": "Unauthorized: Invalid or missing Bearer token" }`.
- **CORS:** Every route handles `OPTIONS` returning `204 No Content` with `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, Authorization`.

---

## 4. Complete Endpoint Reference

### Core Portal Endpoints
| Method | Endpoint | Description | Query Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/health` | Heartbeat, `dbConnected`, `dbMode` (`firebase-admin` / `firebase-client`), headline metrics | — |
| `GET` | `/api/admin/manifest` | Machine-readable UI blueprint (`navigation`, `kpis`, `charts`, `resources`) | — |
| `GET` | `/api/admin/overview` | KPIs, real DB-aggregated `daily`/`monthly` charts, `traffic`, `recentActivity`, `pendingQueues` | `range` (`7d \| 14d \| 30d \| 6m \| 12m`) |

### Users (`users`)
| Method | Endpoint | Description | Params / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/users` | Paginated `{ items, pagination, counts }` | `search`/`q`, `status`, `online`, `sortBy`, `sortOrder`, `page`, `limit` |
| `GET` | `/api/admin/users/:id` | Profile + `conversationCount`, `messageCount`, `recentConversations` | — |
| `PATCH` | `/api/admin/users/:id` | Update `status`, `name`, `role`, `statusMessage`, `suspensionReason` | JSON body |
| `DELETE` | `/api/admin/users/:id` | Delete Firestore profile (+ Firebase Auth user when `firebase-admin` active) | — |
| `POST` | `/api/admin/users/:id/suspend` | Set `status: "Suspended"` | `{ reason?: string }` |
| `POST` | `/api/admin/users/:id/unsuspend` | Restore `status: "Active"` | `{}` |

### Conversations (`chats`)
| Method | Endpoint | Description | Params / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/conversations` | Paginated `{ items, pagination, counts }` | `search`/`q`, `status`, `sortBy`, `sortOrder`, `page`, `limit` |
| `POST` | `/api/admin/conversations` | Create 1-to-1 chat between 2 UIDs | `{ participants: [uid1, uid2], title?: string }` |
| `GET` | `/api/admin/conversations/:id` | Conversation detail + `messageCount` + `recentMessages` (latest 25) | — |
| `PATCH` | `/api/admin/conversations/:id` | Update `status`, `title`, `reason` | JSON body |
| `DELETE` | `/api/admin/conversations/:id` | Cascade-delete messages + conversation doc | — |
| `POST` | `/api/admin/conversations/:id/approve` | Set `status: "Approved"` | `{}` |
| `POST` | `/api/admin/conversations/:id/reject` | Flag/reject (`status: "Rejected"`) | `{ reason?: string }` |

### Messages (`chats/{chatId}/messages`)
Composite ID format: `<chatId>__<messageId>`.

| Method | Endpoint | Description | Params / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/messages` | Paginated cross-chat feed `{ items, pagination, counts }` | `search`/`q`, `chatId`, `senderId`, `status` (`Active \| Edited \| Deleted`), `sortBy`, `sortOrder`, `page`, `limit` |
| `GET` | `/api/admin/messages/:id` | Single message detail | — |
| `PATCH` | `/api/admin/messages/:id` | Edit message `text` or toggle `deleted` | `{ text?: string, deleted?: boolean }` |
| `DELETE` | `/api/admin/messages/:id` | Soft-delete message (`?hard=true` permanently deletes) | `?hard=true` |
| `POST` | `/api/admin/messages/:id/restore` | Restore soft-deleted message | `{}` |

### Blocked Pairs (derived from `users.blockedUsers[]`)
Composite ID format: `<blockerUid>__<blockedUid>`.

| Method | Endpoint | Description | Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/blocks` | Paginated list of active block pairs `{ items, pagination, counts }` | `search`/`q`, `sortBy`, `sortOrder`, `page`, `limit` |
| `DELETE` | `/api/admin/blocks/:id` | Remove block relationship via `arrayRemove` | — |

### Backward-Compatibility Aliases
- `/api/admin/items` & `/api/admin/items/*` re-export the `/api/admin/conversations/*` handlers.
- `/api/admin/items/claims` returns `[]`.

---

## 5. Quick `curl` Examples

```bash
# Health check
curl -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
  https://<your-ghostly-domain>/api/admin/health

# Platform manifest (drives Devinsol Admin UI)
curl -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
  https://<your-ghostly-domain>/api/admin/manifest

# Overview with real 30-day charts
curl -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
  "https://<your-ghostly-domain>/api/admin/overview?range=30d"

# Suspend a user
curl -X POST \
  -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"reason":"Abuse report"}' \
  https://<your-ghostly-domain>/api/admin/users/<UID>/suspend
```

---

## 6. Deployment Checklist

1. Add `ADMIN_API_SECRET_KEY` and `ADMIN_JWT_TOKEN` to Vercel Environment Variables.
2. Add `FIREBASE_SERVICE_ACCOUNT_KEY` (JSON) — or `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` — so `firebase-admin` bypasses Firestore client Security Rules (`health.dbMode` will switch from `"firebase-client"` to `"firebase-admin"`).
3. Add `NEXT_PUBLIC_APP_URL` set to your real production URL (e.g. `https://your-ghostly-app.vercel.app`).
4. Push & redeploy Ghostly on Vercel.
5. In Devinsol Admin (`admin/.env.local`), point `NEXT_PUBLIC_GHOSTLY_PLATFORM_URL` and `NEXT_PUBLIC_GHOSTLY_API_BASE_URL` at your **live production URL** (not `localhost:9002`), restart Devinsol Admin, and ensure `Mock Mode` is switched off.
