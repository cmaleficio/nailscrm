# Spec: Review Management System

## Overview
Add admin-level review management and public review display.

## Requirements

### 1. Review Data Model
- Reviews are already stored in `appointments` table with `reviewRating` and `reviewText`.
- Need an admin API to list, approve, reject, and delete reviews.
- Reviews should be visible to all clients (public) and to admins (admin-only).

### 2. Admin API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `GET /api/appointments/:id/review` | GET | Retrieve a single review by appointment ID (already exists) |
| `GET /api/reviews` | GET | List all reviews (admin only) |
| `POST /api/reviews` | POST | Submit a review (already exists) |
| `POST /api/reviews/approve` | POST | Approve a review (admin) |
| `POST /api/reviews/reject` | POST | Reject a review (admin) |
| `DELETE /api/reviews/:id` | DELETE | Delete a review (admin) |

### 3. Admin UI
- **Admin Dashboard** - Add a section to list all reviews with:
  - Appointment ID, client name, rating, text, status (approved/rejected)
  - Action buttons: Approve, Reject, Delete
- **Reviews Management Page** (`/admin/reviews`) - Full list with filtering by date, status, etc.

### 4. Public Review Display
- **Main Page** (`/`) - Add a "Reviews" section showing recent reviews (e.g., last 10 reviews) with:
  - Rating, client name, service, date, text snippet
  - Link to the review page for full view
- **Reviews Section** (`/reviews`) - List all public reviews with:
  - Sorting by date (newest first)
  - Filtering by status (approved only)
  - Pagination
  - Each review item links to its detail page

### 5. Review Form Enhancement
- Add "My Reviews" section to client profile showing their own reviews.
- Allow clients to see their own reviews in the main page.

### 6. Permissions
- Admin only: All review management endpoints (GET, POST, PUT, DELETE)
- All users: GET `/api/appointments/:id/review` (view own reviews)
- All users: GET `/api/reviews` (view public reviews)

## Data Flow

1. **Client submits review** → `POST /api/appointments/:id/review` → stored in `appointments.reviewRating` and `appointments.reviewText`
2. **Admin views reviews** → `GET /api/reviews` → list all reviews
3. **Admin approves/rejects** → `POST /api/reviews/{id}/approve` or `POST /api/reviews/{id}/reject` → updates `reviewStatus` (or adds a `isApproved` flag)
4. **Client sees reviews** → Main page shows recent reviews; `/reviews` page shows full list
5. **Review deletion** → `DELETE /api/reviews/:id` → removes review from DB

## API Design

### GET /api/reviews
- **Path**: `/api/reviews`
- **Query params**: `status` (filter by approved/rejected), `page`, `limit`
- **Response**: Array of review objects with `id`, `appointmentId`, `clientName`, `rating`, `text`, `status`
- **Auth**: Admin only

### POST /api/reviews
- **Body**: `{ rating: number (1-5), text: string }`
- **Auth**: Client (own appointment)
- **Response**: Success with review ID

### POST /api/reviews/approve
- **Body**: `{ id: string }`
- **Auth**: Admin
- **Response**: Approval confirmation

### POST /api/reviews/reject
- **Body**: `{ id: string }`
- **Auth**: Admin
- **Response**: Rejection confirmation

### DELETE /api/reviews/:id
- **Auth**: Admin
- **Response**: Deletion confirmation

## UI Components

### Admin Reviews Page (`/admin/reviews`)
- Table with columns: ID, Appointment, Client, Rating, Text (truncated), Status, Actions (Approve/Reject/Delete)
- Filters: Status, Date range
- Pagination

### Main Page (Home) - Reviews Section
- Card grid of recent reviews (last 10-20)
- Each card: rating, client name, service, date, "View review"
- Link to detail page

### Reviews Page (`/reviews`)
- List of all approved reviews
- Sort by date (newest first)
- Filter by status
- Pagination
- Each item: rating, client, service, date, text snippet, link

### Client Profile - My Reviews
- Section showing reviews written by the client
- Same cards as main page

## Implementation Steps

1. **Create Admin Review API endpoints** (`/api/reviews`)
2. **Create Admin Reviews UI** (`/admin/reviews`)
3. **Add Reviews section to Home page** (`/`)
4. **Create Reviews page** (`/reviews`)
5. **Add "My Reviews" to client profile**
6. **Update permissions** (ensure admin-only for write, public for read)
7. **Test** - Verify all flows work correctly

## Dependencies
- `drizzle-orm` for DB queries
- `next/auth` for admin auth checks
- Existing `ReviewForm` component (already exists)
- Existing `ReviewPage` component (already exists)

## Risks & Considerations
- **Data privacy**: Only approved reviews should be public. Unapproved reviews should be hidden from clients.
- **Performance**: Listing all reviews on the main page could be large; use pagination and limit to recent reviews.
- **Security**: Ensure admin-only endpoints are properly protected with `hasPermission`.
- **History**: When a review is approved/rejected, the original review data remains but its status changes.
