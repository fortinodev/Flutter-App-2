# Saga Pattern - Testing Guide

**Status**: ✅ Implemented and Deployed  
**Pattern**: Choreography (Event-Driven)  
**Contexts**: Catalog ↔ Lending  
**Operation**: BorrowBook (Distributed Transaction)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    SAGA CHOREOGRAPHY FLOW                        │
└─────────────────────────────────────────────────────────────────┘

Client                Lending Context         EventBridge          Catalog Context         Lending Context
  │                         │                      │                      │                      │
  │  POST /borrow-book      │                      │                      │                      │
  ├────────────────────────>│                      │                      │                      │
  │                         │                      │                      │                      │
  │  202 Accepted           │ 1. Create SagaState  │                      │                      │
  │  { sagaId: "..." }      │    (INITIATED)       │                      │                      │
  │<────────────────────────┤                      │                      │                      │
  │                         │                      │                      │                      │
  │                         │ BookReservation      │                      │                      │
  │                         │   Requested          │                      │                      │
  │                         ├─────────────────────>│                      │                      │
  │                         │                      │                      │                      │
  │                         │                      │ 2. Validate & Reserve│                      │
  │                         │                      ├─────────────────────>│                      │
  │                         │                      │                      │                      │
  │                         │                      │                      │ Decrement copies     │
  │                         │                      │                      │ (2 → 1)             │
  │                         │                      │                      │                      │
  │                         │                      │   BookReserved       │                      │
  │                         │                      │<─────────────────────┤                      │
  │                         │                      │                      │                      │
  │                         │                      │         3. Create Loan + Complete Saga      │
  │                         │                      ├────────────────────────────────────────────>│
  │                         │                      │                      │                      │
  │                         │                      │                      │  Update SagaState    │
  │                         │                      │                      │  (COMPLETED)         │
  │                         │                      │                      │  Publish Events      │
  │                         │                      │                      │                      │
```

---

## Prerequisites

### 1. Deploy Infrastructure

```bash
cd c:\projets2026\flutter_application_2_for\cdk
npx cdk deploy --require-approval never
```

**Expected Output:**
```
✅  CdkStack

Outputs:
CdkStack.CatalogTableName = Library-Catalog-Books
CdkStack.EventBusName = library-domain-events
CdkStack.LendingTableName = Library-Lending-Books
```

### 2. Add Test Book to Catalog

Create `test-book-item.json`:
```json
{
  "isbn": {"S": "978-0134685991"},
  "title": {"S": "Effective Java"},
  "author": {"S": "Joshua Bloch"},
  "publishedYear": {"N": "2018"},
  "availableCopies": {"N": "2"},
  "totalCopies": {"N": "2"},
  "updatedAt": {"S": "2026-02-16T10:00:00Z"}
}
```

```bash
aws dynamodb put-item --table-name Library-Catalog-Books --item file://test-book-item.json
```

---

## Test Scenarios

### ✅ Scenario 1: Happy Path (Success)

**Description**: Book available → Reservation succeeds → Loan created → Saga COMPLETED

#### Step 1: Initiate Saga

Create `test-borrow-request.json`:
```json
{
  "body": "{\"isbn\":\"978-0134685991\",\"borrowerId\":\"user-123\",\"dueDate\":\"2026-03-16\"}"
}
```

```bash
aws lambda invoke \
  --function-name Lending-Borrow-Book \
  --cli-binary-format raw-in-base64-out \
  --payload file://test-borrow-request.json \
  response.json

cat response.json
```

**Expected Response:**
```json
{
  "statusCode": 202,
  "body": "{\"sagaId\":\"<uuid>\",\"status\":\"INITIATED\",\"message\":\"...\",\"estimatedCompletionTime\":\"...\"}"
}
```

**Key Observation**: StatusCode 202 (Accepted) indicates async processing.

#### Step 2: Wait for Async Completion

```bash
# Wait 5 seconds for EventBridge events to propagate
Start-Sleep -Seconds 5
```

#### Step 3: Verify Saga State

```bash
# Extract sagaId from response.json first
$sagaId = "<paste-saga-id-here>"

aws dynamodb get-item \
  --table-name Library-Lending-SagaState \
  --key "{\"sagaId\":{\"S\":\"$sagaId\"}}" \
  --query 'Item.{sagaId:sagaId.S,status:status.S,currentStep:currentStep.N,reservationId:reservationId.S,loanId:loanId.S}'
```

**Expected Output:**
```json
{
  "sagaId": "3aff8af6-e2e8-4a44-b096-d70816e70a21",
  "status": "COMPLETED",
  "currentStep": "3",
  "reservationId": "4225b94c-d47c-43e1-a1b3-7736bfe00c84",
  "loanId": "81702f95-c77d-424d-ac0b-1ca6d4ff6498"
}
```

✅ **Success Indicators:**
- `status`: `COMPLETED`
- `currentStep`: `3`
- Both `reservationId` and `loanId` present

#### Step 4: Verify Loan Created

```bash
$loanId = "<paste-loan-id-here>"

aws dynamodb get-item \
  --table-name Library-Lending-Books \
  --key "{\"loanId\":{\"S\":\"$loanId\"}}" \
  --query 'Item.{loanId:loanId.S,isbn:isbn.S,borrowerId:borrowerId.S,status:status.S,dueDate:dueDate.S}'
```

**Expected Output:**
```json
{
  "loanId": "81702f95-c77d-424d-ac0b-1ca6d4ff6498",
  "isbn": "978-0134685991",
  "borrowerId": "user-123",
  "status": "BORROWED",
  "dueDate": "2026-03-16"
}
```

✅ **Verification Points:**
- Loan exists with correct `borrowerId`
- Status is `BORROWED`
- ISBN matches request

#### Step 5: Verify Book Copies Decremented

```bash
aws dynamodb get-item \
  --table-name Library-Catalog-Books \
  --key '{"isbn":{"S":"978-0134685991"}}' \
  --query 'Item.{isbn:isbn.S,title:title.S,availableCopies:availableCopies.N,totalCopies:totalCopies.N}'
```

**Expected Output:**
```json
{
  "isbn": "978-0134685991",
  "title": "Effective Java",
  "availableCopies": "1",
  "totalCopies": "2"
}
```

✅ **Key Point**: `availableCopies` decremented from 2 → 1

---

### ❌ Scenario 2: Failure Path (Book Not Available)

**Description**: No copies available → Reservation fails → Saga FAILED

#### Step 1: Borrow All Copies

```bash
# Borrow the last copy
aws lambda invoke \
  --function-name Lending-Borrow-Book \
  --cli-binary-format raw-in-base64-out \
  --payload file://test-borrow-request.json \
  response2.json
```

#### Step 2: Attempt Another Borrow (Should Fail)

```bash
# Wait 5 seconds
Start-Sleep -Seconds 5

# Try to borrow again (no copies left)
aws lambda invoke \
  --function-name Lending-Borrow-Book \
  --cli-binary-format raw-in-base64-out \
  --payload file://test-borrow-request.json \
  response3.json

cat response3.json
```

#### Step 3: Verify Saga Failed

```bash
$failedSagaId = "<paste-saga-id-from-response3>"

aws dynamodb get-item \
  --table-name Library-Lending-SagaState \
  --key "{\"sagaId\":{\"S\":\"$failedSagaId\"}}" \
  --query 'Item.{sagaId:sagaId.S,status:status.S,failureReason:failureReason.S}'
```

**Expected Output:**
```json
{
  "sagaId": "...",
  "status": "FAILED",
  "failureReason": "No copies available"
}
```

❌ **Failure Indicators:**
- `status`: `FAILED`
- `failureReason`: Describes why (e.g., "No copies available", "Book not found")
- NO `loanId` (loan never created)

---

## Monitoring & Logs

### CloudWatch Logs

#### 1. Saga Initiation
```bash
aws logs tail /aws/lambda/Lending-Borrow-Book --since 5m --format short
```

**Expected Logs:**
```
17:36:20 - ✅ Saga 3aff8af6... initiated for user user-123
17:36:21 - 📤 BookReservationRequested published
```

#### 2. Book Reservation (Catalog)
```bash
aws logs tail /aws/lambda/Catalog-OnBookReservationRequested --since 5m --format short
```

**Expected Logs:**
```
17:36:21 - 📥 Received BookReservationRequested event
17:36:22 - 📖 Processing book reservation for saga 3aff8af6...
17:36:22 - ✅ Book reserved: 978-0134685991 (1 copies remaining)
17:36:23 - 📤 BookReserved event published
```

#### 3. Loan Creation (Lending)
```bash
aws logs tail /aws/lambda/Lending-OnBookReserved --since 5m --format short
```

**Expected Logs:**
```
17:36:23 - 📥 Received BookReserved event
17:36:24 - 📚 Book 978-0134685991 reserved. Creating loan...
17:36:24 - 💾 Saga state saved: BOOK_RESERVED
17:36:24 - ✅ Loan 81702f95... created successfully
17:36:25 - 💾 Saga state saved: COMPLETED
17:36:25 - 🎉 Saga 3aff8af6... COMPLETED successfully
```

---

## Saga State Queries

### Find All Sagas
```bash
aws dynamodb scan --table-name Library-Lending-SagaState
```

### Find Failed Sagas
```bash
aws dynamodb query \
  --table-name Library-Lending-SagaState \
  --index-name StatusIndex \
  --key-condition-expression "statusIndex = :status" \
  --expression-attribute-values '{":status":{"S":"FAILED"}}'
```

### Find Compensating Sagas
```bash
aws dynamodb query \
  --table-name Library-Lending-SagaState \
  --index-name StatusIndex \
  --key-condition-expression "statusIndex = :status" \
  --expression-attribute-values '{":status":{"S":"COMPENSATING"}}'
```

---

## Performance Metrics

Based on test execution (2026-02-16):

| **Metric** | **Value** |
|-----------|----------|
| **Total Saga Duration** | ~5 seconds |
| **Saga Initiation** | 1.7s (Lambda cold start + DynamoDB write) |
| **Catalog Reservation** | 1.3s (Lambda cold start + DynamoDB update) |
| **Loan Creation** | 1.8s (Lambda cold start + DynamoDB write) |
| **Event Propagation** | <1s (EventBridge) |

**Optimization Opportunities:**
- Use provisioned concurrency to reduce cold starts
- Batch DynamoDB writes where possible
- Consider SQS for event buffering at high volume

---

## Troubleshooting

### Issue 1: Saga Stuck in INITIATED

**Symptom**: Saga never moves past INITIATED state

**Possible Causes:**
1. EventBridge rule not triggering
2. Catalog lambda failing
3. Book not in Catalog table

**Debug Steps:**
```bash
# Check EventBridge rule exists
aws events list-rules --name-prefix Catalog-OnBookReservation

# Check Catalog lambda logs
aws logs tail /aws/lambda/Catalog-OnBookReservationRequested --since 10m

# Verify book exists
aws dynamodb get-item --table-name Library-Catalog-Books --key '{"isbn":{"S":"978-0134685991"}}'
```

### Issue 2: Loan Not Created Despite COMPLETED Saga

**Symptom**: Saga shows COMPLETED but no loan in database

**Debug Steps:**
```bash
# Check Lending lambda logs
aws logs tail /aws/lambda/Lending-OnBookReserved --since 10m

# Scan for loans with borrowerId
aws dynamodb query \
  --table-name Library-Lending-Books \
  --index-name BorrowerIndex \
  --key-condition-expression "borrowerId = :borrower" \
  --expression-attribute-values '{":borrower":{"S":"user-123"}}'
```

### Issue 3: Copies Not Decremented

**Symptom**: availableCopies unchanged after saga

**Debug Steps:**
```bash
# Check Catalog lambda logs for errors
aws logs tail /aws/lambda/Catalog-OnBookReservationRequested --since 10m --filter-pattern 'ERROR'

# Verify DynamoDB permissions
aws iam get-role-policy \
  --role-name <catalog-lambda-role> \
  --policy-name DefaultPolicy
```

---

## Clean Up Test Data

```bash
# Delete test book
aws dynamodb delete-item --table-name Library-Catalog-Books --key '{"isbn":{"S":"978-0134685991"}}'

# Delete test loans
aws dynamodb delete-item --table-name Library-Lending-Books --key '{"loanId":{"S":"<loan-id>"}}'

# Delete saga states
aws dynamodb delete-item --table-name Library-Lending-SagaState --key '{"sagaId":{"S":"<saga-id>"}}'

# Or destroy entire stack
npx cdk destroy --force
```

---

## Next Steps

1. **Implement Compensation**: Test saga failure with compensation (e.g., loan creation fails after reservation)
2. **Add Retry Logic**: Implement retry with exponential backoff for transient failures
3. **Circuit Breaker**: Add circuit breaker for Catalog service failures
4. **Dead Letter Queue**: Configure DLQ for failed events
5. **Monitoring Dashboard**: Create CloudWatch dashboard for saga metrics
6. **API Gateway**: Add API Gateway for HTTP access (currently Lambda-only)

---

## References

- [SAGA_PATTERN.md](./SAGA_PATTERN.md) - Complete theory and patterns
- [Lending Saga README](../lib/contexts/lending/domain/sagas/README.md) - Implementation details
- AWS Lambda Functions: `Lending-Borrow-Book`, `Catalog-OnBookReservationRequested`, `Lending-OnBookReserved`
- DynamoDB Tables: `Library-Lending-SagaState`, `Library-Catalog-Books`, `Library-Lending-Books`
- EventBridge Bus: `library-domain-events`
