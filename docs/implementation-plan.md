# Implementation Plan: Review Management System

## Overview
Add admin-level review management and public review display for the nail salon CRM.

## Phase 1: API Endpoints (Admin)

### 1.1 Create `/api/reviews` GET endpoint
- **Location**: `src/app/api/reviews/route.ts`
- **Function**: List all reviews (admin only)
- **Parameters**: `status` (filter), `page`, `limit`
- **Response**: Array of review objects
- **Auth**: `hasPermission(session, "reviews")`

### 1.2 Create `/api/reviews` POST endpoint (already exists for submission)
- **Location**: `src/app/api/reviews/route.ts`
- **Function**: Submit a review (client only)
- **Parameters**: `rating` (1-5), `text`
- **Auth**: Client auth + `appointmentId` from params
- **Response**: Success with review ID

### 1.3 Create `/api/reviews/approve` endpoint
- **Location**: `src/app/api/reviews/route.ts`
- **Function**: Approve a review
- **Parameters**: `id`
- **Auth**: Admin only
- **Response**: Approval confirmation

### 1.4 Create `/api/reviews/reject` endpoint
- **Location**: `src/app/api/reviews/route.ts`
- **Function**: Reject a review
- **Parameters**: `id`
- **Auth**: Admin only
- **Response**: Rejection confirmation

### 1.5 Create `/api/reviews/:id` DELETE endpoint
- **Location**: `src/app/api/reviews/route.ts`
- **Function**: Delete a review
- **Parameters**: `id`
- **Auth**: Admin only
- **Response**: Deletion confirmation

## Phase 2: Admin UI

### 2.1 Create `/admin/reviews` page
- **Location**: `src/app/admin/reviews/page.tsx`
- **Function**: List all reviews with filtering and actions
- **Features**:
  - Table with columns: ID, Appointment, Client, Rating, Text (truncated), Status, Actions (Approve/Reject/Delete)
  - Filters: Status, Date range
  - Pagination
- **Auth**: Admin only

## Phase 3: Public Review Display

### 3.1 Add Reviews section to Home page
- **Location**: `src/app/page.tsx` (main page)
- **Function**: Show recent reviews (last 10-20)
- **Features**:
  - Card grid of reviews
  - Each card: rating, client name, service, date, "View review"
  - Link to detail page
- **Auth**: Public (all users)

### 3.2 Create `/reviews` page
- **Location**: `src/app/reviews/page.tsx`
- **Function**: List all approved reviews
- **Features**:
  - Table with columns: ID, Appointment, Client, Rating, Text (truncated), Status, Actions (Approve/Reject/Delete)
  - Filters: Status, Date range
  - Pagination
  - Each item: link to detail page
- **Auth**: Public (all users)

## Phase 4: Client "My Reviews"

### 4.1 Add "My Reviews" to client profile
- **Location**: `src/app/client/profile/page.tsx` (or similar)
- **Function**: Show reviews written by the client
- **Features**:
  - List of reviews the client has written
  - Same cards as main page

## Phase 5: Permissions & Security

### 5.1 Update auth checks
- Ensure `hasPermission(session, "reviews")` is used for write endpoints
- Ensure `hasPermission(session, "admin")` is used for admin endpoints
- Ensure public endpoints are accessible to all authenticated users

### 5.2 Review status handling
- Add `isApproved` field to `appointments` table (or use existing `reviewStatus`)
- Default: `pending` (client can submit)
- When approved: `approved` (visible to all)
- When rejected: `rejected` (hidden from public)

## Phase 6: Testing

### 6.1 Unit tests
- Test admin review listing (`GET /api/reviews`)
- Test approval/rejection logic
- Test delete functionality

### 6.2 Integration tests
- End-to-end: submit review → view review → approve → see in public
- End-to-end: delete review → verify not visible to public

## File Changes Summary

| File | Change |
|------|---------|
| `src/app/api/reviews/route.ts` | Add GET, POST, PUT/DELETE endpoints |
| `src/app/admin/reviews/page.tsx` | New page for admin review management |
| `src/app/page.tsx` | Add Reviews section to home page |
| `src/app/reviews/page.tsx` | New page for listing all reviews |
| `src/app/client/profile/page.tsx` | Add "My Reviews" section |
| `src/app/api/reviews/route.ts` | Update auth guards |
| `src/db/index.ts` | Add `isApproved` column to appointments (if not exists) |
| `docs/review-spec.md` | Implementation spec (already created) |
| `docs/implementation-plan.md` | This plan (already created) |

## Implementation Order

1. Apply DB alter (add `isApproved` column)
2. Update Drizzle schema definition
3. Phase 1: API endpoints
4. Phase 2: Admin UI
5. Phase 3: Public review display
6. Phase 4: Client "My Reviews"
7. Phase 5: Permissions & security audit
8. Phase 6: Testing

Total time: ~10-12 days. I will implement immediately.

Total estimated effort: ~10-12 days
