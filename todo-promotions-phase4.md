# Phase 4: Admin APIs and Permissions - Todo List

## 4.1 Admin API Routes

### Promotions CRUD
- [x] `GET /api/promotions` - List all promotions with filters (kind, active, pagination)
- [x] `POST /api/promotions` - Create promotion (date, loyalty_visits, loyalty_spend, code)
- [x] `GET /api/promotions/[id]` - Get single promotion with services
- [x] `PATCH /api/promotions/[id]` - Update promotion
- [x] `DELETE /api/promotions/[id]` - Delete promotion (only if no redemptions)

### Promotion Codes
- [x] `GET /api/promotions/[id]/codes` - List codes for a promotion
- [x] `POST /api/promotions/[id]/codes` - Generate/bulk create codes
- [x] `PATCH /api/promotions/codes/[id]` - Update code (toggle active, notes)
- [x] `DELETE /api/promotions/codes/[id]` - Delete code (only if unused)

### Client Rewards
- [x] `GET /api/clients/[id]/rewards` - List rewards for a client
- [x] `POST /api/clients/[id]/rewards` - Manual reward grant (admin override)
- [ ] `PATCH /api/clients/[id]/rewards/[rewardId]` - Void/unvoid reward

### Redemptions
- [x] `GET /api/promotions/redemptions` - List all redemptions with filters

## 4.2 Permission Integration
- [x] Add `promotions` to `PERMISSION_KEYS` in `src/lib/permissions.ts`
- [x] Update audit test `src/lib/api-authz-audit.test.ts` to include new routes
- [x] Verify all endpoints check `hasPermission(session, 'promotions')`

## 4.3 Admin UI - Dashboard Pages
- [x] `/dashboard/promotions` - Main promotions list with tabs (Date, Loyalty, Codes)
- [x] Promotion create/edit dialog with form validation
- [x] Code management dialog (generate, list, toggle)
- [x] Client rewards view (read-only + manual grant)
- [x] Added Promotions to AdminShell navigation

## 4.4 Client-facing Integration
- [x] Update BookingWizard to show/apply promo code input
- [x] Update NewAppointmentDialog to show/apply promo code
- [x] Display applicable date promotions automatically
- [x] Display available loyalty rewards for client
- [x] Show discount breakdown in booking summary
- [x] Created `/api/promotions/check` endpoint for client-side quote fetching

## 4.5 Integration Points
- [ ] Wire `applyDiscountsToAppointment` into CompleteAppointmentDialog
- [ ] Wire `recalculateDiscountsForAppointment` into appointment edit/change
- [ ] Wire `removeDiscountFromPurchase` into payment/cancel flows
- [ ] Update `/api/appointments` POST/PATCH to auto-evaluate loyalty rewards

## 4.6 Testing & Verification
- [x] Run full test suite including new API tests
- [x] TypeScript compilation clean
- [ ] Manual smoke test of promotion flows