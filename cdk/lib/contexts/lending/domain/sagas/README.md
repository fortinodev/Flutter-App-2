# Saga Implementation - Borrow Book Process

## 📊 Saga Overview

Este directorio contiene la implementación del **Borrow Book Saga** usando **Choreography Pattern**.

### ¿Qué es una Saga?

Una transacción distribuida que coordina múltiples servicios. Como no tenemos transacciones ACID globales, usamos:
1. **Local transactions**: Cada servicio maneja su propia transacción
2. **Events**: Coordinación mediante eventos entre servicios
3. **Compensating actions**: Rollback semántico si algo falla

---

## 🔄 Borrow Book Saga Flow (Choreography)

```
┌──────────────────────────────────────────────────────────────────┐
│                     BORROW BOOK SAGA                             │
│                  (Distributed Transaction)                       │
└──────────────────────────────────────────────────────────────────┘

USER REQUEST
     │
     ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 1: Initiate Saga (Lending Context)                    │
│ ─────────────────────────────────────────────────────────── │
│ UseCase: InitiateBorrowBookSagaUseCase                    │
│                                                              │
│ Actions:                                                     │
│  1. Create SagaState (status: INITIATED)                   │
│  2. Save to SagaStateRepository                            │
│  3. Publish: BookReservationRequested event                │
│                                                              │
│ State: INITIATED                                            │
└─────────────────────────────────────────────────────────────┘
     │
     │ BookReservationRequested event
     │
     ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 2a: Reserve Book (Catalog Context)                    │
│ ─────────────────────────────────────────────────────────── │
│ Consumer: OnBookReservationRequestedHandler                 │
│                                                              │
│ Actions:                                                     │
│  1. Check if book available (availableCopies > 0)          │
│  2. If YES:                                                 │
│     • Decrement availableCopies                            │
│     • Create reservation record                             │
│     • Publish: BookReserved event ✅                       │
│  3. If NO:                                                  │
│     • Publish: BookReservationFailed event ❌              │
└─────────────────────────────────────────────────────────────┘
     │
     ├─────────────── BookReserved (SUCCESS PATH) ─────────────┐
     │                                                          │
     ▼                                                          │
┌────────────────────────────────────────────────────────┐    │
│ STEP 3a: Create Loan (Lending Context - Success)      │    │
│ ────────────────────────────────────────────────────── │    │
│ Consumer: ProcessBookReservedUseCase                   │    │
│                                                         │    │
│ Actions:                                                │    │
│  1. Update SagaState (status: BOOK_RESERVED)          │    │
│  2. Create Loan (borrowerId, isbn, dueDate)           │    │
│  3. Update SagaState (status: LOAN_CREATED)           │    │
│  4. Update SagaState (status: COMPLETED) ✅           │    │
│  5. Publish: LoanCreated event                         │    │
│  6. Publish: BookBorrowed event                        │    │
│                                                         │    │
│ State: COMPLETED ✅                                    │    │
└────────────────────────────────────────────────────────┘    │
                                                               │
     ┌─── BookReservationFailed (FAILURE PATH) ───────────────┘
     │
     ▼
┌────────────────────────────────────────────────────────┐
│ STEP 3b: Handle Failure (Lending Context - Failure)   │
│ ────────────────────────────────────────────────────── │
│ Consumer: ProcessBookReservationFailedUseCase          │
│                                                         │
│ Actions:                                                │
│  1. Update SagaState (status: FAILED)                  │
│  2. Set failureReason                                  │
│  3. Log for analytics                                  │
│                                                         │
│ State: FAILED ❌                                       │
│ Note: NO compensation needed (Catalog never changed)   │
└────────────────────────────────────────────────────────┘
```

---

## 💥 Compensation Flow (ROLLBACK)

¿Qué pasa si la creación del Loan falla DESPUÉS de que el libro fue reservado?

```
┌──────────────────────────────────────────────────────────────┐
│ COMPENSATION SCENARIO                                        │
│ (Libro reservado, pero Loan falla)                          │
└──────────────────────────────────────────────────────────────┘

Catalog: Book Reserved ✅
  ├── availableCopies: 5 → 4
  └── reservation created

     │
     ▼

Lending: Loan Creation FAILS ❌
  └── Reason: User exceeded max loans (5)

     │
     ▼

COMPENSATE (Rollback)
  ├── 1. Update SagaState (status: COMPENSATING)
  ├── 2. Publish: ReservationCancellationRequested
  │      └── data: { reservationId, reason: 'LOAN_FAILED' }
  └── 3. Update SagaState (status: COMPENSATED)

     │
     ▼

Catalog: Cancel Reservation
  ├── Increment availableCopies: 4 → 5
  ├── Delete reservation record
  └── Publish: ReservationCancelled

     │
     ▼

FINAL STATE: Saga COMPENSATED ✅
  └── Book available again, no loan created
```

---

## 📂 File Structure

```
sagas/
├── borrow-book-saga.types.ts               # Saga state + Domain events
│   ├── BorrowBookSagaState                 # Tracks saga progress
│   ├── BookReservationRequested            # STEP 1 → STEP 2
│   ├── BookReserved                        # STEP 2 → STEP 3 (success)
│   ├── BookReservationFailed               # STEP 2 → FAILED
│   ├── LoanCreated                         # STEP 3 completion
│   └── ReservationCancellationRequested    # Compensation event
│
└── README.md                               # This file
```

---

## 🎯 Key Concepts Demonstrated

### 1. **Choreography Pattern**
- No hay orquestador central
- Cada servicio publica eventos y reacciona a eventos
- Descentralizado y escalable

### 2. **Failure as First-Class Concept**
- `BookReservationFailed` es un evento normal (no exception)
- Saga state tiene `status: FAILED`
- Analytics puede rastrear qué sagas fallan más

### 3. **Compensating Actions**
- No hay "rollback" tradicional
- `ReservationCancellationRequested` deshace el efecto de `BookReserved`
- Semantic compensation: Incrementar availableCopies

### 4. **Eventual Consistency**
- Sistema puede estar temporalmente inconsistente
- Ejemplo: Libro reservado pero loan aún no creado
- Al final, todo converge a estado consistente (COMPLETED o COMPENSATED)

### 5. **Saga State Tracking**
- `SagaStateRepository` rastrea cada saga
- Útil para debugging y monitoring
- Query: ¿Cuántas sagas están en estado COMPENSATING?

---

## 🧪 Testing the Saga

### Happy Path (Success)

```bash
# 1. Initiate saga
POST /lending/borrow-book-saga
{
  "userId": "user123",
  "isbn": "978-0134685991",
  "dueDate": "2026-03-15T23:59:59Z"
}

# Response: { sagaId: "abc-123", status: "INITIATED" }

# 2. Check saga state
GET /lending/sagas/abc-123
# Response: { status: "INITIATED", currentStep: 1 }

# 3. Wait for events to process (~2 seconds)

# 4. Check final state
GET /lending/sagas/abc-123
# Response: { status: "COMPLETED", loanId: "xyz-789" }
```

### Failure Path (Book not available)

```bash
# 1. Try to borrow book with 0 copies
POST /lending/borrow-book-saga
{
  "userId": "user456",
  "isbn": "978-INVALID",
  "dueDate": "2026-03-15T23:59:59Z"
}

# 2. Check saga state
GET /lending/sagas/def-456
# Response: { status: "FAILED", failureReason: "NOT_AVAILABLE: No copies available" }
```

### Compensation Path (Loan creation fails)

```bash
# Scenario: User already has 5 loans (max limit)

# 1. Initiate saga
POST /lending/borrow-book-saga
{
  "userId": "user-with-5-loans",
  "isbn": "978-0134685991",
  "dueDate": "2026-03-15T23:59:59Z"
}

# 2. Book gets reserved (availableCopies: 5 → 4)

# 3. Loan creation fails (max loans exceeded)

# 4. Compensation triggered automatically

# 5. Check final state
GET /lending/sagas/ghi-789
# Response: { status: "COMPENSATED", failureReason: "MAX_LOANS_EXCEEDED" }

# 6. Verify book is available again
GET /catalog/books/978-0134685991
# Response: { availableCopies: 5 } (restored!)
```

---

## 📊 Monitoring Sagas

### Query saga states

```typescript
// Find stuck sagas (for alerting)
const stuckSagas = await sagaRepository.findCompensating();
// Alert if > 10 sagas in COMPENSATING for > 5 minutes

// Analyze failures
const failedSagas = await sagaRepository.findFailed(100);
const reasons = failedSagas.reduce((acc, saga) => {
  acc[saga.failureReason] = (acc[saga.failureReason] || 0) + 1;
  return acc;
}, {});
// Result: { "NOT_AVAILABLE": 45, "MAX_LOANS_EXCEEDED": 12 }
```

---

## 🚀 Future Enhancements

1. **Timeout Handling**
   - If Catalog doesn't respond in 30s → Auto-compensate
   - Implement with scheduled Lambda checking saga age

2. **Retry Logic**
   - If compensation fails → Retry with exponential backoff
   - Max 3 attempts → Send to DLQ for manual intervention

3. **Saga Visualization**
   - Build UI showing saga state machine
   - Real-time updates via WebSocket

4. **Step Functions Integration**
   - Move to AWS Step Functions for orchestration
   - Keep event-driven for non-critical paths

---

## 🔗 Related Documentation

- [../../../docs/SAGA_PATTERN.md](../../../docs/SAGA_PATTERN.md) - Saga theory
- [../../../docs/HEXAGONAL_ARCHITECTURE.md](../../../docs/HEXAGONAL_ARCHITECTURE.md) - Architecture overview
- [../../../docs/DDD.md](../../../docs/DDD.md) - Domain events
