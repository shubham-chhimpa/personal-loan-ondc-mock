# PRD: ONDC FIS12 — Personal Loan with Account Aggregator (Mock Implementation)

**Version:** 1.0.0  
**Domain:** ONDC:FIS12 (Financial Services — Personal Loan)  
**Spec Branch:** release-FIS12-2.0.2  
**Stack:** React (Frontend) + Django (Backend)  
**Purpose:** Dummy/mock implementation for interview demonstration — no real ONDC gateway, no real AA, no real lender APIs

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Core Concepts](#3-core-concepts)
4. [Beckn Protocol Fundamentals](#4-beckn-protocol-fundamentals)
5. [Full API Flow with Payloads](#5-full-api-flow-with-payloads)
6. [Django Backend Specification](#6-django-backend-specification)
7. [React Frontend Specification](#7-react-frontend-specification)
8. [Database Models](#8-database-models)
9. [Mock Services](#9-mock-services)
10. [URL Routes](#10-url-routes)
11. [State Machine](#11-state-machine)
12. [Error Handling](#12-error-handling)
13. [Project Structure](#13-project-structure)
14. [Implementation Order](#14-implementation-order)

---

## 1. Project Overview

### What We Are Building

A full-stack mock of an ONDC Financial Services Personal Loan journey with Account Aggregator (AA) consent flow. The system simulates:

- **BAP (Buyer App Platform):** The borrower-facing loan marketplace (our React app + Django BAP service)
- **BPP (Buyer/Protocol Provider):** The lender's system (mocked Django BPP service in the same project)
- **Account Aggregator:** Consent and financial data broker (mocked Django AA service in the same project)
- **ONDC Gateway:** Broadcast layer (bypassed — BAP calls BPP directly in mock)

### What This Is NOT

- Not connected to real ONDC network or registry
- Not connected to real AA providers (Setu, Onemoney, Finvu etc.)
- Not connected to real KYC, eMandate, or eSign providers
- No real money, no real loan disbursement

### Key Beckn Async Contract

**Every action call (search, select, init, confirm) is asynchronous:**

```
BAP ──POST /bpp/search──►  BPP
BAP ◄── {ack: "ACK"} ───   BPP    ← immediate, synchronous
         [BPP processes...]
BAP ◄──POST /bap/on_search─ BPP    ← BPP calls BAP's callback URL
BAP ──── {ack: "ACK"} ──►  BPP    ← BAP acks the callback
```

React never blocks waiting for data. It triggers an action, gets an ACK, then polls session state until the BPP callback arrives.

---

## 2. System Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        React Frontend (Port 3000)                    │
│                                                                      │
│  UI triggers actions         Polls session state every 1.5s         │
│  POST /api/bap/trigger/*  ←→  GET /api/bap/session/<txn_id>/        │
└──────────────────┬─────────────────────────┬────────────────────────┘
                   │ HTTP                     │ HTTP
                   ▼                          ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     Django Project (Port 8000)                       │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    App: bap                                  │   │
│  │                                                              │   │
│  │  Outbound (BAP → BPP):       Inbound (BPP → BAP callbacks): │   │
│  │  POST /bpp/search            POST /bap/on_search            │   │
│  │  POST /bpp/select            POST /bap/on_select            │   │
│  │  POST /bpp/select_1          POST /bap/on_select_1          │   │
│  │  POST /bpp/select_2          POST /bap/on_select_2          │   │
│  │  POST /bpp/init_1            POST /bap/on_init_1            │   │
│  │  POST /bpp/init_2            POST /bap/on_init_2            │   │
│  │  POST /bpp/init_3            POST /bap/on_init_3            │   │
│  │  POST /bpp/confirm           POST /bap/on_confirm           │   │
│  │  POST /bpp/status            POST /bap/on_status            │   │
│  │                                                              │   │
│  │  State API for React:                                        │   │
│  │  GET  /api/bap/session/<txn_id>/                            │   │
│  │  POST /api/bap/trigger/<action>/                            │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    App: bpp  (Mock Lender)                   │   │
│  │                                                              │   │
│  │  Inbound (from BAP):         Outbound (back to BAP):        │   │
│  │  POST /bpp/search      →     POST /bap/on_search            │   │
│  │  POST /bpp/select      →     POST /bap/on_select            │   │
│  │  POST /bpp/select_1    →     POST /bap/on_select_1          │   │
│  │  POST /bpp/select_2    →     POST /bap/on_select_2          │   │
│  │  POST /bpp/init_1      →     POST /bap/on_init_1            │   │
│  │  POST /bpp/init_2      →     POST /bap/on_init_2            │   │
│  │  POST /bpp/init_3      →     POST /bap/on_init_3            │   │
│  │  POST /bpp/confirm     →     POST /bap/on_confirm           │   │
│  │  POST /bpp/status      →     POST /bap/on_status            │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    App: aa   (Mock Account Aggregator)       │   │
│  │                                                              │   │
│  │  POST /aa/consent/create                                     │   │
│  │  GET  /aa/consent/<consent_id>/                             │   │
│  │  POST /aa/consent/<consent_id>/approve/   ← user action     │   │
│  │  POST /aa/consent/<consent_id>/reject/    ← user action     │   │
│  │  POST /aa/data-session/create/            ← called by BPP   │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

### Why One Django Project for Both BAP and BPP

In production, BAP and BPP are separate organizations with separate servers. In this mock:
- They live in the same Django project as separate apps
- They communicate via internal HTTP calls (localhost to localhost)
- BPP's callback to BAP uses `http://localhost:8000/bap/on_*`
- This is explicitly a mock simplification — mention this in the interview

---

## 3. Core Concepts

### Transaction ID vs Message ID

| Field | Scope | Purpose |
|---|---|---|
| `transaction_id` | Entire loan journey | Links all API calls for one application — same UUID from search to confirm |
| `message_id` | Single action | Unique per call — e.g. each `select` has its own message_id |

### Beckn Context Object

Every API payload (both action and callback) carries this context:

```json
{
  "context": {
    "domain": "ONDC:FIS12",
    "action": "search",
    "version": "2.0.0",
    "bap_id": "mock-bap.example.com",
    "bap_uri": "http://localhost:8000",
    "bpp_id": "mock-bpp.example.com",
    "bpp_uri": "http://localhost:8000",
    "transaction_id": "txn-uuid-here",
    "message_id": "msg-uuid-here",
    "timestamp": "2024-04-20T10:00:00.000Z",
    "ttl": "PT10M",
    "location": {
      "country": { "code": "IND" },
      "city": { "code": "*" }
    }
  }
}
```

For callbacks (`on_search`, `on_select`, etc.), the `action` field changes to the callback name but `transaction_id` stays the same.

### ACK Response

Every endpoint (both BAP and BPP) must immediately return ACK before doing any processing:

```json
{
  "message": {
    "ack": {
      "status": "ACK"
    }
  },
  "error": null
}
```

On error:
```json
{
  "message": {
    "ack": {
      "status": "NACK"
    }
  },
  "error": {
    "code": "10000",
    "message": "Invalid request"
  }
}
```

---

## 4. Beckn Protocol Fundamentals

### The Full Call Sequence (FIS12 Personal Loan with AA)

```
Phase 1: Discovery
  BAP → search         → BPP   (find lenders offering personal loans)
  BPP → on_search      → BAP   (catalog of lenders + loan products)

Phase 2: Offer Selection
  BAP → select         → BPP   (user picks a lender/product)
  BPP → on_select      → BAP   (loan application form schema)

Phase 3: Loan Form + AA Consent
  BAP → select_1       → BPP   (loan form data + AA handle)
  BPP → on_select_1    → BAP   (consent URL from AA, awaiting consent)
  [User approves AA consent on mock AA screen]
  [AA POSTs webhook to BPP: consent ACTIVE]
  BAP → select_2       → BPP   (notify BPP: consent approved)
  BPP → on_select_2    → BAP   (final loan offers based on AA financial data)

Phase 4: KYC
  BPP → on_status      → BAP   (unsolicited: KYC_INITIATED, KYC URL)
  [User completes mock KYC - static OTP 123456]
  BPP → on_status      → BAP   (unsolicited: KYC_COMPLETED)
  BAP → init_1         → BPP   (KYC done, select final offer, disbursement account)
  BPP → on_init_1      → BAP   (eMandate setup URL)

Phase 5: eMandate
  [User sets up mock eNACH]
  BPP → on_status      → BAP   (unsolicited: EMANDATE_SUCCESS)
  BAP → init_2         → BPP   (eMandate done, proceed)
  BPP → on_init_2      → BAP   (loan agreement PDF URL + eSign URL)

Phase 6: eSign + Confirm
  [User signs mock loan agreement]
  BPP → on_status      → BAP   (unsolicited: ESIGN_SUCCESS)
  BAP → init_3         → BPP   (eSign done)
  BPP → on_init_3      → BAP   (ready for confirm)
  BAP → confirm        → BPP   (final loan confirmation)
  BPP → on_confirm     → BAP   (LOAN_ACTIVE, loan_id, disbursement details)

Phase 7: Lifecycle
  BAP → status         → BPP   (poll loan status)
  BPP → on_status      → BAP   (DISBURSED / REPAYMENT_DUE / etc.)
```

---

## 5. Full API Flow with Payloads

### 5.1 search / on_search

**BAP sends to BPP — `/bpp/search`**
```json
{
  "context": {
    "domain": "ONDC:FIS12",
    "action": "search",
    "version": "2.0.0",
    "bap_id": "mock-bap.example.com",
    "bap_uri": "http://localhost:8000",
    "transaction_id": "a9aaecca-10b7-4d19-b640-b047a7c621195",
    "message_id": "bb579fb8-cb82-4824-be12-fcbc405b6001",
    "timestamp": "2024-04-20T10:00:00.000Z",
    "ttl": "PT10M",
    "location": { "country": { "code": "IND" }, "city": { "code": "*" } }
  },
  "message": {
    "intent": {
      "category": {
        "descriptor": { "code": "PERSONAL_LOAN" }
      },
      "loan": {
        "amount": { "currency": "INR", "value": "500000" },
        "tenure": { "value": "24", "unit": "MONTHS" }
      },
      "payment": {
        "collected_by": "BPP",
        "tags": [
          {
            "descriptor": { "code": "BUYER_FINDER_FEES" },
            "list": [
              { "descriptor": { "code": "BUYER_FINDER_FEES_PERCENTAGE" }, "value": "0" }
            ]
          }
        ]
      }
    }
  }
}
```

**BPP returns immediately:** `{ "message": { "ack": { "status": "ACK" } } }`

**BPP then calls BAP — `/bap/on_search`**
```json
{
  "context": {
    "domain": "ONDC:FIS12",
    "action": "on_search",
    "version": "2.0.0",
    "bap_id": "mock-bap.example.com",
    "bap_uri": "http://localhost:8000",
    "bpp_id": "mock-bpp.example.com",
    "bpp_uri": "http://localhost:8000",
    "transaction_id": "a9aaecca-10b7-4d19-b640-b047a7c621195",
    "message_id": "bb579fb8-cb82-4824-be12-fcbc405b6002",
    "timestamp": "2024-04-20T10:00:02.000Z",
    "ttl": "PT10M",
    "location": { "country": { "code": "IND" }, "city": { "code": "*" } }
  },
  "message": {
    "catalog": {
      "descriptor": { "name": "Mock Lender Bank" },
      "providers": [
        {
          "id": "mock-lender-001",
          "descriptor": {
            "name": "QuickCash Bank",
            "short_desc": "Instant personal loans up to ₹10L",
            "images": [{ "url": "https://placeholder.com/logo.png" }]
          },
          "items": [
            {
              "id": "item-personal-loan-001",
              "descriptor": { "name": "Personal Loan", "code": "PERSONAL_LOAN" },
              "tags": [
                {
                  "descriptor": { "code": "LOAN_INFO" },
                  "list": [
                    { "descriptor": { "code": "INTEREST_RATE_TYPE" }, "value": "FIXED" },
                    { "descriptor": { "code": "MIN_INTEREST_RATE" }, "value": "10.5" },
                    { "descriptor": { "code": "MAX_INTEREST_RATE" }, "value": "18.0" },
                    { "descriptor": { "code": "MIN_LOAN_AMOUNT" }, "value": "50000" },
                    { "descriptor": { "code": "MAX_LOAN_AMOUNT" }, "value": "1000000" },
                    { "descriptor": { "code": "MIN_TENURE" }, "value": "12" },
                    { "descriptor": { "code": "MAX_TENURE" }, "value": "60" },
                    { "descriptor": { "code": "TENURE_UNIT" }, "value": "MONTHS" }
                  ]
                },
                {
                  "descriptor": { "code": "AA_SUPPORTED" },
                  "list": [
                    { "descriptor": { "code": "AA_ID" }, "value": "mock-aa.example.com" }
                  ]
                }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

---

### 5.2 select / on_select

**BAP → BPP — `/bpp/select`** (user picks lender + product)
```json
{
  "context": { "...same context...", "action": "select", "message_id": "new-uuid" },
  "message": {
    "order": {
      "provider": { "id": "mock-lender-001" },
      "items": [{ "id": "item-personal-loan-001" }],
      "loan": {
        "amount": { "currency": "INR", "value": "500000" },
        "tenure": { "value": "24", "unit": "MONTHS" }
      }
    }
  }
}
```

**BPP → BAP — `/bap/on_select`** (returns loan application form schema)
```json
{
  "context": { "...same context...", "action": "on_select" },
  "message": {
    "order": {
      "provider": { "id": "mock-lender-001" },
      "items": [{ "id": "item-personal-loan-001" }],
      "xinput": {
        "form": {
          "url": "http://localhost:8000/bpp/forms/loan-application/",
          "mime_type": "text/html",
          "resubmit": false
        },
        "required": true
      }
    }
  }
}
```

---

### 5.3 select_1 / on_select_1 (Loan Form + AA Trigger)

**BAP → BPP — `/bpp/select_1`** (loan form data with AA handle)
```json
{
  "context": { "...same context...", "action": "select" },
  "message": {
    "order": {
      "provider": { "id": "mock-lender-001" },
      "items": [{ "id": "item-personal-loan-001" }],
      "xinput": {
        "form_response": {
          "status": "SUCCESS",
          "submission_id": "form-sub-001"
        }
      },
      "tags": [
        {
          "descriptor": { "code": "LOAN_APPLICATION" },
          "list": [
            { "descriptor": { "code": "APPLICANT_NAME" }, "value": "Rahul Sharma" },
            { "descriptor": { "code": "MOBILE" }, "value": "9999999999" },
            { "descriptor": { "code": "PAN" }, "value": "ABCDE1234F" },
            { "descriptor": { "code": "MONTHLY_INCOME" }, "value": "75000" },
            { "descriptor": { "code": "EMPLOYER_NAME" }, "value": "Tech Corp Pvt Ltd" },
            { "descriptor": { "code": "EMPLOYMENT_TYPE" }, "value": "SALARIED" }
          ]
        },
        {
          "descriptor": { "code": "AA_INFO" },
          "list": [
            { "descriptor": { "code": "AA_ID" }, "value": "mock-aa.example.com" },
            { "descriptor": { "code": "VUA" }, "value": "9999999999@mock-aa" }
          ]
        }
      ]
    }
  }
}
```

**BPP — on receiving select_1:**
1. Creates AA consent request by calling `/aa/consent/create/`
2. Gets back a `consent_id` and `consent_url`
3. Calls back BAP with `/bap/on_select_1` containing the consent URL

**BPP → BAP — `/bap/on_select_1`** (AA consent URL)
```json
{
  "context": { "...same context...", "action": "on_select" },
  "message": {
    "order": {
      "provider": { "id": "mock-lender-001" },
      "items": [{ "id": "item-personal-loan-001" }],
      "tags": [
        {
          "descriptor": { "code": "AA_CONSENT" },
          "list": [
            { "descriptor": { "code": "CONSENT_ID" }, "value": "consent-uuid-here" },
            {
              "descriptor": { "code": "CONSENT_URL" },
              "value": "http://localhost:3000/aa-consent/consent-uuid-here"
            },
            { "descriptor": { "code": "STATUS" }, "value": "PENDING" }
          ]
        }
      ]
    }
  }
}
```

---

### 5.4 AA Consent Flow (Mock)

**React redirects user to `/aa-consent/<consent_id>` page**

This is a dedicated React page that renders the mock AA consent screen:
- Shows what data is being requested (Bank statements, salary, deposits)
- Shows duration and purpose (Loan underwriting)
- Has "Link Bank Account" step (mock — static OTP 123456)
- Has "Approve Consent" and "Reject Consent" buttons

**On Approve — React calls BAP trigger:**
```
POST /api/bap/trigger/aa-consent-approved/
{ "consent_id": "consent-uuid-here", "transaction_id": "txn-uuid-here" }
```

**BAP calls AA service:**
```
POST /aa/consent/<consent_id>/approve/
```

**AA service:**
1. Updates `ConsentArtefact` status to `ACTIVE`
2. Generates mock financial data (bank statements, salary slips)
3. POSTs webhook to BPP: `POST /bpp/aa-webhook/`

**AA → BPP webhook payload:**
```json
{
  "consent_id": "consent-uuid-here",
  "status": "ACTIVE",
  "vua": "9999999999@mock-aa",
  "financial_data": {
    "accounts": [
      {
        "account_type": "SAVINGS",
        "bank": "Mock State Bank",
        "account_masked": "XXXX1234",
        "balance": 125000
      }
    ],
    "transactions_summary": {
      "avg_monthly_credit": 75000,
      "avg_monthly_debit": 52000,
      "months_analyzed": 6
    },
    "salary_credits": [75000, 75000, 75000, 74500, 75000, 75000]
  }
}
```

---

### 5.5 select_2 / on_select_2 (Post AA — Final Offers)

**BAP → BPP — `/bpp/select_2`** (notify BPP consent is approved)
```json
{
  "context": { "...same context...", "action": "select" },
  "message": {
    "order": {
      "tags": [
        {
          "descriptor": { "code": "AA_CONSENT" },
          "list": [
            { "descriptor": { "code": "CONSENT_ID" }, "value": "consent-uuid-here" },
            { "descriptor": { "code": "STATUS" }, "value": "ACTIVE" }
          ]
        }
      ]
    }
  }
}
```

**BPP → BAP — `/bap/on_select_2`** (final personalized loan offers)
```json
{
  "context": { "...same context...", "action": "on_select" },
  "message": {
    "order": {
      "provider": { "id": "mock-lender-001" },
      "items": [
        {
          "id": "offer-001",
          "descriptor": { "name": "Personal Loan — Standard" },
          "price": { "currency": "INR", "value": "500000" },
          "tags": [
            {
              "descriptor": { "code": "LOAN_OFFER" },
              "list": [
                { "descriptor": { "code": "LOAN_AMOUNT" }, "value": "500000" },
                { "descriptor": { "code": "INTEREST_RATE" }, "value": "12.5" },
                { "descriptor": { "code": "TENURE" }, "value": "24" },
                { "descriptor": { "code": "TENURE_UNIT" }, "value": "MONTHS" },
                { "descriptor": { "code": "EMI" }, "value": "23687" },
                { "descriptor": { "code": "PROCESSING_FEE" }, "value": "2500" },
                { "descriptor": { "code": "TOTAL_REPAYMENT" }, "value": "568488" }
              ]
            }
          ]
        }
      ],
      "xinput": {
        "form": {
          "url": "http://localhost:8000/bpp/forms/kyc/",
          "mime_type": "text/html"
        },
        "required": true
      }
    }
  }
}
```

**After on_select_2, BPP immediately sends an unsolicited on_status to trigger KYC:**
```json
{
  "context": { "...same context...", "action": "on_status" },
  "message": {
    "order": {
      "fulfillments": [
        {
          "state": {
            "descriptor": { "code": "KYC_INITIATED" }
          },
          "tags": [
            {
              "descriptor": { "code": "KYC" },
              "list": [
                {
                  "descriptor": { "code": "KYC_URL" },
                  "value": "http://localhost:3000/kyc/<transaction_id>"
                },
                { "descriptor": { "code": "KYC_TYPE" }, "value": "AADHAAR_OTP" }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

---

### 5.6 KYC (Mock)

React renders `/kyc/<transaction_id>` page:
- Aadhaar number input field
- "Get OTP" button → always succeeds in mock
- OTP input → static OTP `123456`
- On success → calls `POST /api/bap/trigger/kyc-complete/`

BAP calls `/bpp/kyc-done/` → BPP sends unsolicited `on_status` with `KYC_COMPLETED`.

---

### 5.7 init_1 / on_init_1 (Post KYC → eMandate)

**BAP → BPP — `/bpp/init_1`**
```json
{
  "context": { "...same context...", "action": "init" },
  "message": {
    "order": {
      "items": [{ "id": "offer-001" }],
      "tags": [
        {
          "descriptor": { "code": "DISBURSEMENT_ACCOUNT" },
          "list": [
            { "descriptor": { "code": "ACCOUNT_NUMBER" }, "value": "1234567890" },
            { "descriptor": { "code": "IFSC" }, "value": "SBIN0001234" },
            { "descriptor": { "code": "ACCOUNT_HOLDER_NAME" }, "value": "Rahul Sharma" }
          ]
        }
      ]
    }
  }
}
```

**BPP → BAP — `/bap/on_init_1`** (eMandate URL)
```json
{
  "context": { "...same context...", "action": "on_init" },
  "message": {
    "order": {
      "fulfillments": [
        {
          "state": { "descriptor": { "code": "EMANDATE_INITIATED" } },
          "tags": [
            {
              "descriptor": { "code": "EMANDATE" },
              "list": [
                {
                  "descriptor": { "code": "EMANDATE_URL" },
                  "value": "http://localhost:3000/emandate/<transaction_id>"
                },
                { "descriptor": { "code": "MANDATE_TYPE" }, "value": "E_NACH" },
                { "descriptor": { "code": "DEBIT_AMOUNT" }, "value": "23687" },
                { "descriptor": { "code": "FREQUENCY" }, "value": "MONTHLY" }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

---

### 5.8 eMandate (Mock)

React renders `/emandate/<transaction_id>`:
- Shows mandate details: ₹23,687/month, NACH/UPI Autopay
- Bank selection dropdown (mocked)
- "Approve Mandate" button
- On success → `POST /api/bap/trigger/emandate-complete/`

BPP sends unsolicited `on_status` with `EMANDATE_SUCCESS`.

---

### 5.9 init_2 / on_init_2 (Post eMandate → eSign)

**BAP → BPP — `/bpp/init_2`**
```json
{
  "context": { "...same context...", "action": "init" },
  "message": {
    "order": {
      "tags": [
        {
          "descriptor": { "code": "EMANDATE" },
          "list": [
            { "descriptor": { "code": "STATUS" }, "value": "SUCCESS" },
            { "descriptor": { "code": "MANDATE_ID" }, "value": "mandate-mock-001" }
          ]
        }
      ]
    }
  }
}
```

**BPP → BAP — `/bap/on_init_2`** (eSign URL)
```json
{
  "context": { "...same context...", "action": "on_init" },
  "message": {
    "order": {
      "docs": [
        {
          "descriptor": { "code": "LOAN_AGREEMENT" },
          "url": "http://localhost:8000/bpp/docs/loan-agreement/<transaction_id>/",
          "mime_type": "application/pdf"
        }
      ],
      "fulfillments": [
        {
          "state": { "descriptor": { "code": "ESIGN_INITIATED" } },
          "tags": [
            {
              "descriptor": { "code": "ESIGN" },
              "list": [
                {
                  "descriptor": { "code": "ESIGN_URL" },
                  "value": "http://localhost:3000/esign/<transaction_id>"
                },
                { "descriptor": { "code": "ESIGN_TYPE" }, "value": "AADHAAR_ESIGN" }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

---

### 5.10 eSign (Mock)

React renders `/esign/<transaction_id>`:
- Shows loan agreement summary (amount, tenure, EMI, ROI)
- "View Full Agreement" link (PDF in new tab — BPP serves a generated HTML page)
- Aadhaar last 4 digits input
- "Get OTP" → static OTP `123456`
- "Sign Agreement" button
- On success → `POST /api/bap/trigger/esign-complete/`

BPP sends unsolicited `on_status` with `ESIGN_SUCCESS`.

---

### 5.11 init_3 / on_init_3 (Post eSign)

**BAP → BPP — `/bpp/init_3`**
```json
{
  "context": { "...same context...", "action": "init" },
  "message": {
    "order": {
      "tags": [
        {
          "descriptor": { "code": "ESIGN" },
          "list": [
            { "descriptor": { "code": "STATUS" }, "value": "SUCCESS" },
            { "descriptor": { "code": "SIGNED_DOC_ID" }, "value": "signed-doc-mock-001" }
          ]
        }
      ]
    }
  }
}
```

**BPP → BAP — `/bap/on_init_3`**
```json
{
  "context": { "...same context...", "action": "on_init" },
  "message": {
    "order": {
      "fulfillments": [
        {
          "state": { "descriptor": { "code": "LOAN_AGREEMENT_SIGNED" } }
        }
      ]
    }
  }
}
```

---

### 5.12 confirm / on_confirm (Final Disbursement)

**BAP → BPP — `/bpp/confirm`**
```json
{
  "context": { "...same context...", "action": "confirm" },
  "message": {
    "order": {
      "provider": { "id": "mock-lender-001" },
      "items": [{ "id": "offer-001" }]
    }
  }
}
```

**BPP → BAP — `/bap/on_confirm`**
```json
{
  "context": { "...same context...", "action": "on_confirm" },
  "message": {
    "order": {
      "id": "LOAN-MOCK-20240420-001",
      "status": "ACTIVE",
      "provider": { "id": "mock-lender-001" },
      "items": [{ "id": "offer-001" }],
      "fulfillments": [
        {
          "state": { "descriptor": { "code": "LOAN_DISBURSED" } },
          "tags": [
            {
              "descriptor": { "code": "DISBURSEMENT" },
              "list": [
                { "descriptor": { "code": "LOAN_ID" }, "value": "LOAN-MOCK-20240420-001" },
                { "descriptor": { "code": "DISBURSEMENT_AMOUNT" }, "value": "497500" },
                { "descriptor": { "code": "DISBURSEMENT_DATE" }, "value": "2024-04-20" },
                { "descriptor": { "code": "FIRST_EMI_DATE" }, "value": "2024-05-20" }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

---

### 5.13 Monitoring Consent (Post-Disbursement)

After loan is active, BPP also sends an unsolicited `on_status` requesting a **monitoring consent** (separate from underwriting consent). This is a periodic consent allowing lender to monitor borrower's financials.

**BPP → BAP — `/bap/on_status`** (monitoring consent request)
```json
{
  "context": { "...same context...", "action": "on_status" },
  "message": {
    "order": {
      "fulfillments": [
        {
          "state": { "descriptor": { "code": "MONITORING_CONSENT_REQUESTED" } },
          "tags": [
            {
              "descriptor": { "code": "AA_CONSENT" },
              "list": [
                { "descriptor": { "code": "CONSENT_TYPE" }, "value": "MONITORING" },
                { "descriptor": { "code": "CONSENT_PURPOSE" }, "value": "Loan monitoring" },
                { "descriptor": { "code": "FETCH_TYPE" }, "value": "PERIODIC" },
                { "descriptor": { "code": "FREQUENCY" }, "value": "MONTHLY" },
                {
                  "descriptor": { "code": "CONSENT_URL" },
                  "value": "http://localhost:3000/aa-consent/monitoring/<consent_id>"
                }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

---

## 6. Django Backend Specification

### 6.1 Project Setup

```
Django 4.2+
Django REST Framework
django-cors-headers
python-dotenv
requests (for internal HTTP calls between BAP and BPP)
```

**settings.py additions:**
```python
INSTALLED_APPS = [
    ...
    'rest_framework',
    'corsheaders',
    'bap',
    'bpp',
    'aa',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    ...
]

CORS_ALLOWED_ORIGINS = ["http://localhost:3000"]

BAP_ID = "mock-bap.example.com"
BAP_URI = "http://localhost:8000"
BPP_ID = "mock-bpp.example.com"
BPP_URI = "http://localhost:8000"
AA_BASE_URL = "http://localhost:8000"
BECKN_DOMAIN = "ONDC:FIS12"
BECKN_VERSION = "2.0.0"
```

### 6.2 Shared Utilities — `core/beckn.py`

```python
import uuid
from datetime import datetime, timezone
from django.conf import settings

def build_context(action, transaction_id=None, message_id=None, bpp_id=None, bpp_uri=None):
    return {
        "domain": settings.BECKN_DOMAIN,
        "action": action,
        "version": settings.BECKN_VERSION,
        "bap_id": settings.BAP_ID,
        "bap_uri": settings.BAP_URI,
        "bpp_id": bpp_id or settings.BPP_ID,
        "bpp_uri": bpp_uri or settings.BPP_URI,
        "transaction_id": transaction_id or str(uuid.uuid4()),
        "message_id": message_id or str(uuid.uuid4()),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ttl": "PT10M",
        "location": {
            "country": {"code": "IND"},
            "city": {"code": "*"}
        }
    }

def ack_response():
    return {"message": {"ack": {"status": "ACK"}}, "error": None}

def nack_response(code="10000", message="Bad request"):
    return {
        "message": {"ack": {"status": "NACK"}},
        "error": {"code": code, "message": message}
    }

def call_bap(endpoint, payload):
    """BPP calls this to send callbacks to BAP."""
    import requests
    import threading
    def _call():
        try:
            requests.post(
                f"{settings.BAP_URI}{endpoint}",
                json=payload,
                timeout=10
            )
        except Exception as e:
            print(f"[BPP→BAP callback failed] {endpoint}: {e}")
    threading.Thread(target=_call).start()

def call_bpp(endpoint, payload):
    """BAP calls this to send actions to BPP."""
    import requests
    response = requests.post(
        f"{settings.BPP_URI}{endpoint}",
        json=payload,
        timeout=10
    )
    return response.json()
```

### 6.3 BAP App — `bap/views.py`

The BAP has two kinds of views:

**A) Trigger endpoints (called by React):**
These translate React UI actions into Beckn protocol calls to BPP.

```python
# Trigger endpoints called by React
POST /api/bap/trigger/search/
POST /api/bap/trigger/select/
POST /api/bap/trigger/select_1/       # form submit + AA handle
POST /api/bap/trigger/select_2/       # AA consent approved
POST /api/bap/trigger/init_1/         # post-KYC, select offer
POST /api/bap/trigger/init_2/         # post-emandate
POST /api/bap/trigger/init_3/         # post-esign
POST /api/bap/trigger/confirm/
POST /api/bap/trigger/status/
POST /api/bap/trigger/kyc-complete/
POST /api/bap/trigger/emandate-complete/
POST /api/bap/trigger/esign-complete/
POST /api/bap/trigger/aa-consent-approved/
```

Each trigger view does:
1. Get or create `LoanSession` by `transaction_id`
2. Build Beckn payload
3. Call BPP via `call_bpp()`
4. Return `{ "status": "ACK", "transaction_id": "..." }` to React

**B) Callback endpoints (called by BPP):**
These receive Beckn callbacks from BPP and update session state.

```python
# Callback endpoints called by BPP
POST /bap/on_search/
POST /bap/on_select/          # handles on_select, on_select_1, on_select_2
POST /bap/on_init/            # handles on_init_1, on_init_2, on_init_3
POST /bap/on_confirm/
POST /bap/on_status/          # handles all unsolicited status updates
```

Each callback view does:
1. Parse `transaction_id` from context
2. Return ACK immediately
3. Update `LoanSession` phase + data

**C) State endpoint (polled by React):**
```python
GET /api/bap/session/<transaction_id>/
→ {
    "transaction_id": "...",
    "phase": "ON_SEARCH",
    "data": { ...latest BPP response... },
    "updated_at": "..."
  }
```

**D) Phase-to-callback mapping logic:**

Since Beckn reuses action names (multiple `on_select` calls happen at different stages), distinguish them by `fulfillment state` in the payload or by the session's current phase:

| Session Phase When Callback Arrives | How to Identify |
|---|---|
| `SELECTING` → `ON_SELECT` | No consent tags in response |
| `FORM_SUBMITTED` → `ON_SELECT_1` | Contains `AA_CONSENT` tag with `PENDING` status |
| `AA_CONSENTED` → `ON_SELECT_2` | Contains loan offer items |
| `KYC_PENDING` → `KYC_INITIATED` | `on_status` with `KYC_INITIATED` |
| `INIT_1_SENT` → `ON_INIT_1` | Contains `EMANDATE` tag |
| `INIT_2_SENT` → `ON_INIT_2` | Contains `ESIGN` tag |
| `INIT_3_SENT` → `ON_INIT_3` | Contains `LOAN_AGREEMENT_SIGNED` |
| `CONFIRMING` → `ON_CONFIRM` | Contains loan_id and `LOAN_DISBURSED` |

### 6.4 BPP App — `bpp/views.py`

The BPP receives Beckn action calls and fires back callbacks asynchronously.

**Pattern for every BPP endpoint:**
```python
@csrf_exempt
def search(request):
    body = json.loads(request.body)
    transaction_id = body['context']['transaction_id']
    bap_uri = body['context']['bap_uri']
    
    # 1. Return ACK immediately
    response = JsonResponse(ack_response())
    
    # 2. Process async and call back BAP
    threading.Thread(
        target=process_search_and_callback,
        args=(transaction_id, bap_uri, body)
    ).start()
    
    return response

def process_search_and_callback(transaction_id, bap_uri, original_body):
    import time
    time.sleep(0.5)  # simulate processing delay (configurable)
    
    payload = build_on_search_payload(transaction_id, original_body)
    requests.post(f"{bap_uri}/bap/on_search/", json=payload, timeout=10)
```

**BPP mock data** — `bpp/mock_data.py`:
```python
LOAN_PRODUCTS = [
    {
        "provider_id": "mock-lender-001",
        "provider_name": "QuickCash Bank",
        "item_id": "item-personal-loan-001",
        "min_rate": 10.5,
        "max_rate": 18.0,
        "min_amount": 50000,
        "max_amount": 1000000,
        "min_tenure": 12,
        "max_tenure": 60,
    }
]

def calculate_emi(principal, annual_rate, months):
    r = annual_rate / (12 * 100)
    emi = principal * r * (1 + r)**months / ((1 + r)**months - 1)
    return round(emi)

def generate_offer(amount, months, rate=12.5):
    emi = calculate_emi(amount, rate, months)
    return {
        "loan_amount": amount,
        "interest_rate": rate,
        "tenure_months": months,
        "emi": emi,
        "processing_fee": max(500, round(amount * 0.005)),
        "total_repayment": emi * months
    }

def generate_mock_loan_id():
    from datetime import datetime
    return f"LOAN-MOCK-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:6].upper()}"
```

### 6.5 AA App — `aa/views.py`

```python
# Endpoints
POST /aa/consent/create/
    body: { vua, fiu_id, purpose, data_range, fi_types, transaction_id }
    → { consent_id, consent_url, status: "PENDING" }

GET  /aa/consent/<consent_id>/
    → { consent_id, status, vua, financial_data (if ACTIVE) }

POST /aa/consent/<consent_id>/approve/
    → Updates status to ACTIVE
    → Generates mock financial data
    → Fires webhook to BPP: POST /bpp/aa-webhook/
    → Returns { status: "ACTIVE" }

POST /aa/consent/<consent_id>/reject/
    → Updates status to REJECTED
    → Fires webhook to BPP: POST /bpp/aa-webhook/
    → Returns { status: "REJECTED" }
```

**Mock Financial Data Generator — `aa/mock_data.py`:**
```python
import random
from datetime import datetime, timedelta

def generate_financial_data(vua):
    monthly_salary = random.choice([50000, 60000, 75000, 90000, 120000])
    return {
        "vua": vua,
        "accounts": [
            {
                "account_type": "SAVINGS",
                "bank": "Mock State Bank",
                "account_masked": f"XXXX{random.randint(1000,9999)}",
                "balance": random.randint(50000, 300000)
            }
        ],
        "transactions_summary": {
            "avg_monthly_credit": monthly_salary,
            "avg_monthly_debit": int(monthly_salary * random.uniform(0.6, 0.8)),
            "months_analyzed": 6
        },
        "salary_credits": [monthly_salary] * 6,
        "bureau_score": random.randint(700, 820)
    }
```

---

## 7. React Frontend Specification

### 7.1 Setup

```
React 18+ with Vite
React Router v6
Axios
TailwindCSS
```

### 7.2 Pages and Routes

| Route | Component | Description |
|---|---|---|
| `/` | `Home` | Landing page with "Apply for Loan" CTA |
| `/apply` | `LoanSearch` | Loan intent form — amount, tenure |
| `/results/:txnId` | `LenderList` | On_search results — list of lenders |
| `/apply/:txnId/form` | `LoanApplicationForm` | Select lender, fill personal details + AA handle |
| `/aa-consent/:consentId` | `AAConsentScreen` | Mock AA consent UI |
| `/apply/:txnId/offers` | `LoanOffers` | Final offers post-AA |
| `/kyc/:txnId` | `KYCScreen` | Mock Aadhaar OTP KYC |
| `/emandate/:txnId` | `EMandateScreen` | Mock eNACH setup |
| `/esign/:txnId` | `ESignScreen` | Mock Aadhaar eSign |
| `/apply/:txnId/confirm` | `LoanConfirmation` | Final confirmation screen |
| `/loan/:loanId` | `LoanDashboard` | Active loan — EMI schedule, status |

### 7.3 Custom Hook — `useTransactionPolling`

This is the core hook used by every page to watch for BPP callback data:

```javascript
// hooks/useTransactionPolling.js

import { useState, useEffect, useRef } from 'react';
import api from '../api';

const PHASE_DONE_MAP = {
  'SEARCHING':         'ON_SEARCH',
  'SELECTING':         'ON_SELECT',
  'FORM_SUBMITTED':    'ON_SELECT_1',
  'AA_CONSENTED':      'ON_SELECT_2',
  'INIT_1_SENT':       'ON_INIT_1',
  'INIT_2_SENT':       'ON_INIT_2',
  'INIT_3_SENT':       'ON_INIT_3',
  'CONFIRMING':        'ON_CONFIRM',
};

export function useTransactionPolling(transactionId, waitingPhase, options = {}) {
  const { interval = 1500, maxAttempts = 40 } = options;
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const attempts = useRef(0);

  useEffect(() => {
    if (!transactionId || !waitingPhase) return;

    const targetPhase = PHASE_DONE_MAP[waitingPhase];
    const timer = setInterval(async () => {
      attempts.current += 1;
      if (attempts.current > maxAttempts) {
        clearInterval(timer);
        setState({ loading: false, data: null, error: 'Timeout waiting for lender response' });
        return;
      }

      try {
        const { data } = await api.get(`/bap/session/${transactionId}/`);
        if (data.phase === targetPhase) {
          clearInterval(timer);
          setState({ loading: false, data: data.data, error: null });
        }
      } catch (e) {
        // keep polling on network errors
      }
    }, interval);

    return () => clearInterval(timer);
  }, [transactionId, waitingPhase]);

  return state;
}
```

### 7.4 Page-level Logic

**LoanSearch.jsx:**
```javascript
const handleSearch = async (intent) => {
  setStatus('loading');
  const { data } = await api.post('/bap/trigger/search/', intent);
  const txnId = data.transaction_id;
  localStorage.setItem('current_txn', txnId);
  navigate(`/results/${txnId}`);
};
```

**LenderList.jsx:**
```javascript
const { loading, data, error } = useTransactionPolling(txnId, 'SEARCHING');

if (loading) return <Spinner message="Finding best loan offers for you..." />;
if (error) return <ErrorState message={error} />;
// render lender cards from data.catalog.providers
```

**LoanApplicationForm.jsx:**
```javascript
const handleSubmit = async (formData) => {
  setStatus('loading');
  await api.post('/bap/trigger/select_1/', {
    transaction_id: txnId,
    ...formData  // name, PAN, mobile, AA handle, employment
  });
  // Now poll for on_select_1 which will have consent URL
  setWaitingFor('FORM_SUBMITTED');
};

const { loading, data } = useTransactionPolling(
  txnId, waitingFor === 'FORM_SUBMITTED' ? 'FORM_SUBMITTED' : null
);

useEffect(() => {
  if (data?.consent_url) {
    // Redirect to AA consent screen
    navigate(`/aa-consent/${data.consent_id}?txn=${txnId}`);
  }
}, [data]);
```

**AAConsentScreen.jsx:**
```javascript
// This is a standalone page mimicking the AA's own webview
const handleApprove = async () => {
  setStatus('processing');
  // 1. Approve in mock AA
  await api.post(`/aa/consent/${consentId}/approve/`);
  // 2. Tell BAP that consent was approved
  await api.post('/bap/trigger/aa-consent-approved/', {
    transaction_id: txnId,
    consent_id: consentId
  });
  // 3. Navigate back to loan flow — poll for on_select_2
  navigate(`/apply/${txnId}/offers`);
};
```

### 7.5 Global State — React Context

```javascript
// context/LoanContext.jsx
const LoanContext = createContext();

export function LoanProvider({ children }) {
  const [session, setSession] = useState({
    transactionId: null,
    phase: 'IDLE',
    lenders: [],
    selectedLender: null,
    selectedOffer: null,
    consentId: null,
    loanId: null,
  });

  return (
    <LoanContext.Provider value={{ session, setSession }}>
      {children}
    </LoanContext.Provider>
  );
}
```

### 7.6 API Client — `api.js`

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json' }
});

export default api;
```

### 7.7 UI Component Library

Use **TailwindCSS** with these custom components:

- `<Spinner message="..." />` — shown during all polling states
- `<LenderCard lender={...} onSelect={...} />` — on_search lender tiles
- `<OfferCard offer={...} onSelect={...} />` — loan offer tiles with EMI breakdown
- `<StepIndicator steps={[...]} currentStep={n} />` — top progress bar
- `<BecknDebugPanel payload={...} />` (optional dev tool) — shows raw Beckn payloads in collapsible panel

### 7.8 Loan Application Form Fields

```
Personal Details:
- Full Name (text)
- Mobile Number (tel, 10 digits)
- PAN Number (text, validated format)
- Date of Birth (date)
- Email (email)

Employment:
- Employment Type (select: SALARIED / SELF_EMPLOYED)
- Employer Name (text)
- Monthly Income (number)
- Work Experience in months (number)

Loan Details:
- Loan Amount (number, shown from search intent)
- Loan Tenure in months (select: 12/24/36/48/60)

Account Aggregator:
- AA Handle (text, placeholder: "9999999999@mock-aa")
  - Help text: "Your Account Aggregator virtual address"
```

---

## 8. Database Models

### `bap/models.py`

```python
from django.db import models

class LoanSession(models.Model):
    """
    Core session model — one per loan application journey.
    Keyed by transaction_id which is the same across all Beckn calls.
    """
    PHASE_CHOICES = [
        ('IDLE', 'Idle'),
        ('SEARCHING', 'Searching — waiting for on_search'),
        ('ON_SEARCH', 'Lenders received'),
        ('SELECTING', 'Selecting lender — waiting for on_select'),
        ('ON_SELECT', 'Form schema received'),
        ('FORM_SUBMITTED', 'Loan form submitted — waiting for AA consent URL'),
        ('ON_SELECT_1', 'AA consent URL received'),
        ('AA_CONSENT_PENDING', 'User on AA consent screen'),
        ('AA_CONSENTED', 'AA consent approved — waiting for final offers'),
        ('ON_SELECT_2', 'Final offers received'),
        ('KYC_PENDING', 'KYC initiated'),
        ('KYC_COMPLETED', 'KYC done'),
        ('INIT_1_SENT', 'Init1 sent — waiting for eMandate URL'),
        ('ON_INIT_1', 'eMandate URL received'),
        ('EMANDATE_PENDING', 'User setting up eMandate'),
        ('EMANDATE_DONE', 'eMandate success'),
        ('INIT_2_SENT', 'Init2 sent — waiting for eSign URL'),
        ('ON_INIT_2', 'eSign URL received'),
        ('ESIGN_PENDING', 'User signing agreement'),
        ('ESIGN_DONE', 'eSign success'),
        ('INIT_3_SENT', 'Init3 sent'),
        ('ON_INIT_3', 'Ready for confirm'),
        ('CONFIRMING', 'Confirm sent — waiting for on_confirm'),
        ('ON_CONFIRM', 'Loan active'),
        ('LOAN_ACTIVE', 'Loan disbursed'),
        ('MONITORING_CONSENT_PENDING', 'Monitoring consent pending'),
    ]

    transaction_id = models.CharField(max_length=255, unique=True, db_index=True)
    phase = models.CharField(max_length=50, choices=PHASE_CHOICES, default='IDLE')

    # Applicant info (set during form submission)
    applicant_name = models.CharField(max_length=255, blank=True)
    mobile = models.CharField(max_length=10, blank=True)
    pan = models.CharField(max_length=10, blank=True)
    aa_handle = models.CharField(max_length=255, blank=True)  # e.g. 9999@mock-aa

    # Loan intent
    requested_amount = models.IntegerField(null=True)
    requested_tenure = models.IntegerField(null=True)  # months

    # BPP selection
    selected_provider_id = models.CharField(max_length=255, blank=True)
    selected_item_id = models.CharField(max_length=255, blank=True)

    # AA
    consent_id = models.CharField(max_length=255, blank=True)
    underwriting_consent_status = models.CharField(max_length=20, blank=True)  # PENDING/ACTIVE/REJECTED
    monitoring_consent_id = models.CharField(max_length=255, blank=True)
    monitoring_consent_status = models.CharField(max_length=20, blank=True)

    # Loan offer selected
    selected_offer = models.JSONField(null=True, blank=True)

    # Post-confirm
    loan_id = models.CharField(max_length=255, blank=True)
    loan_status = models.CharField(max_length=50, blank=True)

    # Latest raw BPP response (what React polls)
    latest_bpp_payload = models.JSONField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"LoanSession {self.transaction_id} [{self.phase}]"
```

### `aa/models.py`

```python
class ConsentArtefact(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('ACTIVE', 'Active'),
        ('REJECTED', 'Rejected'),
        ('REVOKED', 'Revoked'),
        ('EXPIRED', 'Expired'),
    ]

    CONSENT_TYPE_CHOICES = [
        ('UNDERWRITING', 'Loan Underwriting'),
        ('MONITORING', 'Loan Monitoring'),
    ]

    consent_id = models.CharField(max_length=255, unique=True, db_index=True)
    transaction_id = models.CharField(max_length=255, db_index=True)
    fiu_id = models.CharField(max_length=255)  # BPP ID
    vua = models.CharField(max_length=255)     # AA handle of user
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    consent_type = models.CharField(max_length=20, choices=CONSENT_TYPE_CHOICES, default='UNDERWRITING')
    purpose = models.CharField(max_length=255, default='Loan underwriting')
    fetch_type = models.CharField(max_length=20, default='ONETIME')  # ONETIME or PERIODIC

    # Generated mock data (populated on consent approval)
    financial_data = models.JSONField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Consent {self.consent_id} [{self.status}] for {self.vua}"
```

### `bpp/models.py`

```python
class LoanRecord(models.Model):
    """BPP's internal loan tracking."""
    loan_id = models.CharField(max_length=255, unique=True)
    transaction_id = models.CharField(max_length=255, db_index=True)
    applicant_name = models.CharField(max_length=255)
    mobile = models.CharField(max_length=10)
    pan = models.CharField(max_length=10)
    loan_amount = models.IntegerField()
    interest_rate = models.FloatField()
    tenure_months = models.IntegerField()
    emi_amount = models.IntegerField()
    status = models.CharField(max_length=50, default='ACTIVE')
    disbursement_date = models.DateField(null=True)
    offer_details = models.JSONField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

---

## 9. Mock Services

### 9.1 Simulated Delays

Add configurable delays in BPP to simulate real async behavior:

```python
# bpp/config.py
MOCK_DELAYS = {
    'search': 0.8,       # seconds
    'select': 0.5,
    'select_1': 1.2,     # AA consent creation takes time
    'select_2': 2.0,     # credit assessment takes time
    'init_1': 0.6,
    'init_2': 0.4,
    'init_3': 0.3,
    'confirm': 1.5,      # disbursement takes time
}
```

### 9.2 Mock KYC

- Static Aadhaar: `999999999999`
- Static OTP: `123456`
- Always succeeds if these match
- Returns mock Aadhaar data: name, DOB, address

### 9.3 Mock eMandate

- Any bank selection + account number accepted
- "Approve Mandate" always succeeds
- Returns mock mandate ID: `MANDATE-MOCK-{timestamp}`

### 9.4 Mock eSign

- Static Aadhaar last 4: `9999`
- Static OTP: `123456`
- Returns mock signed document ID: `SIGNED-MOCK-{timestamp}`

### 9.5 Mock Loan Agreement PDF

BPP serves a dynamically generated HTML page at:
```
GET /bpp/docs/loan-agreement/<transaction_id>/
```

Returns an HTML page (printable as PDF) containing:
- Borrower name, PAN, mobile
- Loan amount, tenure, interest rate
- EMI schedule table (12 rows if tenure > 12)
- Processing fees and total repayment
- Signature placeholder: "Signed via Aadhaar eSign"

---

## 10. URL Routes

### Django `urls.py`

```python
# project/urls.py
urlpatterns = [
    path('admin/', admin.site.urls),

    # BAP trigger endpoints (called by React)
    path('api/bap/trigger/<str:action>/', bap_views.trigger),
    path('api/bap/session/<str:transaction_id>/', bap_views.get_session_state),

    # BAP callback endpoints (called by BPP)
    path('bap/on_search/', bap_views.on_search),
    path('bap/on_select/', bap_views.on_select),
    path('bap/on_init/', bap_views.on_init),
    path('bap/on_confirm/', bap_views.on_confirm),
    path('bap/on_status/', bap_views.on_status),

    # BPP action endpoints (called by BAP)
    path('bpp/search/', bpp_views.search),
    path('bpp/select/', bpp_views.select),
    path('bpp/init/', bpp_views.init),
    path('bpp/confirm/', bpp_views.confirm),
    path('bpp/status/', bpp_views.status),
    path('bpp/kyc-done/', bpp_views.kyc_done),
    path('bpp/aa-webhook/', bpp_views.aa_webhook),
    path('bpp/docs/loan-agreement/<str:txn_id>/', bpp_views.loan_agreement_doc),
    path('bpp/forms/<str:form_name>/', bpp_views.serve_form),

    # AA endpoints
    path('aa/consent/create/', aa_views.create_consent),
    path('aa/consent/<str:consent_id>/', aa_views.get_consent),
    path('aa/consent/<str:consent_id>/approve/', aa_views.approve_consent),
    path('aa/consent/<str:consent_id>/reject/', aa_views.reject_consent),
    path('aa/data-session/create/', aa_views.create_data_session),
]
```

### React Router `App.jsx`

```jsx
<BrowserRouter>
  <LoanProvider>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/apply" element={<LoanSearch />} />
      <Route path="/results/:txnId" element={<LenderList />} />
      <Route path="/apply/:txnId/form" element={<LoanApplicationForm />} />
      <Route path="/aa-consent/:consentId" element={<AAConsentScreen />} />
      <Route path="/apply/:txnId/offers" element={<LoanOffers />} />
      <Route path="/kyc/:txnId" element={<KYCScreen />} />
      <Route path="/emandate/:txnId" element={<EMandateScreen />} />
      <Route path="/esign/:txnId" element={<ESignScreen />} />
      <Route path="/apply/:txnId/confirm" element={<LoanConfirmation />} />
      <Route path="/loan/:loanId" element={<LoanDashboard />} />
    </Routes>
  </LoanProvider>
</BrowserRouter>
```

---

## 11. State Machine

The `LoanSession.phase` field drives the entire journey. Transitions:

```
IDLE
  └─► SEARCHING ──────────────────────────────► ON_SEARCH
        (BAP sends /bpp/search)                  (BPP sends /bap/on_search)

ON_SEARCH
  └─► SELECTING ──────────────────────────────► ON_SELECT
        (BAP sends /bpp/select)                  (BPP sends /bap/on_select with form)

ON_SELECT
  └─► FORM_SUBMITTED ─────────────────────────► ON_SELECT_1
        (BAP sends /bpp/select_1 with form data)  (BPP sends consent URL)

ON_SELECT_1
  └─► AA_CONSENT_PENDING (user on AA screen)

AA_CONSENT_PENDING
  └─► AA_CONSENTED ────────────────────────────► ON_SELECT_2
        (AA approves → BPP notified → BAP sends    (BPP sends final offers)
         /bpp/select_2)

ON_SELECT_2
  └─► KYC_PENDING (BPP sends unsolicited on_status with KYC_INITIATED)

KYC_PENDING
  └─► KYC_COMPLETED (user completes mock KYC)

KYC_COMPLETED
  └─► INIT_1_SENT ─────────────────────────────► ON_INIT_1
        (BAP sends /bpp/init_1)                   (BPP sends eMandate URL)

ON_INIT_1
  └─► EMANDATE_PENDING (user on eMandate screen)

EMANDATE_PENDING
  └─► EMANDATE_DONE
        (user approves → BPP sends EMANDATE_SUCCESS)

EMANDATE_DONE
  └─► INIT_2_SENT ─────────────────────────────► ON_INIT_2
        (BAP sends /bpp/init_2)                   (BPP sends eSign URL + agreement)

ON_INIT_2
  └─► ESIGN_PENDING (user on eSign screen)

ESIGN_PENDING
  └─► ESIGN_DONE
        (user signs → BPP sends ESIGN_SUCCESS)

ESIGN_DONE
  └─► INIT_3_SENT ─────────────────────────────► ON_INIT_3
        (BAP sends /bpp/init_3)                   (BPP confirms ready)

ON_INIT_3
  └─► CONFIRMING ──────────────────────────────► ON_CONFIRM
        (BAP sends /bpp/confirm)                  (BPP sends LOAN_DISBURSED)

ON_CONFIRM
  └─► LOAN_ACTIVE

LOAN_ACTIVE
  └─► MONITORING_CONSENT_PENDING
        (BPP sends unsolicited on_status for monitoring consent)
```

---

## 12. Error Handling

### BPP Error Responses

```json
{
  "context": { "...context..." },
  "error": {
    "code": "40001",
    "message": "Loan application rejected — credit score below minimum threshold",
    "paths": "message.order.tags.LOAN_INFO"
  }
}
```

**Common error codes to mock:**
| Code | Scenario |
|---|---|
| `40001` | Credit score too low (trigger if income < 20000) |
| `40002` | AA consent rejected by user |
| `40003` | KYC failed |
| `40004` | eMandate failed |
| `40005` | Loan amount exceeds eligibility |
| `50001` | BPP internal error (mock for demo) |

### React Error Handling

Every polling hook returns `{ loading, data, error }`. When `error` is set:
- Show `<ErrorState>` component with message and "Try Again" button
- Log the Beckn error code if available

### Backend Error Handling

Wrap all BPP processing in try-catch. If processing fails, call back BAP with error payload instead of success payload.

---

## 13. Project Structure

```
ondc-loan-mock/
│
├── backend/                          # Django project
│   ├── manage.py
│   ├── requirements.txt
│   │     django>=4.2
│   │     djangorestframework
│   │     django-cors-headers
│   │     requests
│   │     python-dotenv
│   ├── .env
│   │     SECRET_KEY=...
│   │     DEBUG=True
│   │     DATABASE_URL=sqlite:///db.sqlite3
│   │     BAP_ID=mock-bap.example.com
│   │     BAP_URI=http://localhost:8000
│   │     BPP_ID=mock-bpp.example.com
│   │     BPP_URI=http://localhost:8000
│   │
│   ├── config/                       # Django settings
│   │   ├── settings.py
│   │   └── urls.py
│   │
│   ├── core/                         # Shared utilities
│   │   ├── beckn.py                  # Context builder, ack_response, call_bap, call_bpp
│   │   └── utils.py
│   │
│   ├── bap/                          # BAP app
│   │   ├── models.py                 # LoanSession
│   │   ├── views.py                  # trigger/* + on_* callbacks + session state
│   │   └── migrations/
│   │
│   ├── bpp/                          # BPP app (Mock Lender)
│   │   ├── models.py                 # LoanRecord
│   │   ├── views.py                  # search, select, init, confirm + callbacks
│   │   ├── mock_data.py              # LOAN_PRODUCTS, generate_offer, calculate_emi
│   │   └── migrations/
│   │
│   └── aa/                           # AA app (Mock Account Aggregator)
│       ├── models.py                 # ConsentArtefact
│       ├── views.py                  # consent CRUD + approve/reject
│       ├── mock_data.py              # generate_financial_data
│       └── migrations/
│
└── frontend/                         # React + Vite project
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx                   # Router setup
        ├── api.js                    # Axios instance
        ├── context/
        │   └── LoanContext.jsx
        ├── hooks/
        │   └── useTransactionPolling.js
        ├── components/
        │   ├── Spinner.jsx
        │   ├── LenderCard.jsx
        │   ├── OfferCard.jsx
        │   ├── StepIndicator.jsx
        │   └── BecknDebugPanel.jsx   # optional dev tool
        └── pages/
            ├── Home.jsx
            ├── LoanSearch.jsx
            ├── LenderList.jsx
            ├── LoanApplicationForm.jsx
            ├── AAConsentScreen.jsx
            ├── LoanOffers.jsx
            ├── KYCScreen.jsx
            ├── EMandateScreen.jsx
            ├── ESignScreen.jsx
            ├── LoanConfirmation.jsx
            └── LoanDashboard.jsx
```

---

## 14. Implementation Order

Build in this order to have something demoable at each step:

### Sprint 1 — Core Async Pipeline (Day 1)
1. Django project skeleton — all 3 apps, models, migrations
2. `core/beckn.py` — context builder, ack, call_bap, call_bpp
3. BPP `search` endpoint with async callback to BAP `on_search`
4. BAP `trigger/search/` + `on_search` callback + `session state` endpoint
5. React: LoanSearch page + LenderList page with polling hook
6. **Verify:** search triggers, ACK returns, BPP callbacks, React shows lenders

### Sprint 2 — Form + AA Consent Flow (Day 1-2)
7. BPP `select` and `select_1` endpoints
8. AA `create_consent`, `approve_consent`, `reject_consent`, webhook to BPP
9. React: LoanApplicationForm, AAConsentScreen
10. React: LoanOffers page (post AA)
11. **Verify:** full flow from search → form → AA consent → offers

### Sprint 3 — KYC + eMandate + eSign (Day 2)
12. BPP unsolicited `on_status` for KYC, emandate, esign triggers
13. BAP `init_1`, `init_2`, `init_3` endpoints
14. React: KYCScreen, EMandateScreen, ESignScreen
15. **Verify:** post-offer flow → KYC → eMandate → eSign

### Sprint 4 — Confirm + Dashboard (Day 2-3)
16. BPP `confirm` endpoint + `on_confirm` callback
17. React: LoanConfirmation page + LoanDashboard
18. Monitoring consent request from BPP post-confirm
19. **Verify:** complete end-to-end journey

### Sprint 5 — Polish (Day 3)
20. StepIndicator progress bar across all pages
21. BecknDebugPanel (collapsible raw payload viewer)
22. Error scenarios (consent rejected, low credit score)
23. Mobile-responsive TailwindCSS styling

---

## Appendix: Key Things to Mention in the Interview

1. **Async over sync:** Real ONDC is pure async — BAP exposes `/on_*` callback URLs. Our polling approach is a demo simplification; production uses WebSocket/SSE or message queues.

2. **ONDC Gateway skipped:** In production, `search` goes to the ONDC gateway which broadcasts to all registered BPPs. We call the mock BPP directly.

3. **AA is off-network:** The Account Aggregator flow (consent, data fetch) happens outside the Beckn protocol — it's a side-channel between BPP (as FIU) and the AA network. ONDC just passes the consent URL/handle through Beckn tags.

4. **Monitoring consent is separate:** Post-disbursement, the lender holds a `PERIODIC` AA consent (not one-time) to monitor borrower financials throughout the loan tenure. This is modeled as a second `ConsentArtefact`.

5. **transaction_id is sacred:** It threads the entire journey. Every API call, every model record, every React route uses it as the primary key.

6. **BPP has two consent types in `select_1`:** The supported AA IDs come from `on_search` catalog tags. BAP should only show AA handles supported by the selected BPP.