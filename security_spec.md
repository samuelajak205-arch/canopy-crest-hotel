# Security Specification for Lumina Hotel

## 1. Data Invariants
- A **Booking** cannot exist without a valid user ID, room ID, check-in/check-out dates, and total price.
- Dates must be strictly validated: check-out must be after check-in.
- Bookings are immutable once created (except for status changes, e.g., cancellation).
- Users can only read/manage their own bookings.

## 2. The "Dirty Dozen" Payloads (Examples)
1. Creating a booking without `userId`.
2. Updating `totalPrice` after booking creation.
3. Changing `roomId` on an existing booking.
4. Setting `checkOut` before `checkIn`.
5. Booking for more guests than a room's `capacity`.
6. Injecting a "Ghost Field" (e.g., `isAdmin: true` in booking data).
7. Accessing another user's booking via direct `getDoc`.
8. Updating a booking status to a non-terminal value after it has been "cancelled".
9. Creating a booking with a massive ID string (over 128 chars).
10. Attempting to create a booking without `email_verified: true`.
11. Modifying `createdAt` during an update.
12. Attempting to query all bookings without filtering by `userId`.

## 3. Test Runner (Conceptual)
All "Dirty Dozen" payloads must trigger `PERMISSION_DENIED` in `firestore.rules`.
