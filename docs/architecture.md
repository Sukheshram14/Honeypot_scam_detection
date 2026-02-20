# HoneyPot AI Architecture

## Overview
HoneyPot AI is an agentic scam detection system built using Node.js and Express.js, designed to safely interact with, analyze, and extract actionable intelligence from scammers. It uses a combination of regex-based fast-pass extraction and a large language model (Groq's Llama 3.1) for deep semantic analysis and dynamic persona generation.

## Core Capabilities
- **Intelligence Extraction Engine**: Scrapes and normalizes phone numbers, emails, UPI IDs, bank accounts, and URLs.
- **Scam Detection Engine**: Analyzes conversation history for manipulation, urgency, and fraud tactics.
- **Agentic Persona Engine**: Generates coherent, believable responses mimicking a confused but cooperative user to maximize engagement duration.
- **Reporting Service**: Automatically sends compiled intelligence to the evaluator's webhook at the conclusion of the session.

---

## High-Level System Architecture

```mermaid
graph TD
    A[Scammer / Evaluator] -->|POST /api/chat| B[Express.js Server]
    
    B --> C{MongoDB Session Check}
    C -->|New Session| D[Create DB Record]
    C -->|Existing Session| E[Fetch & Decrypt History]

    B --> F[Intelligence Extractor]
    F -->|Regex Matching| G[(MongoDB Database)]

    B --> H[Scam Detector Engine]
    H -->|System Prompt Rules| I[Groq LLM API]
    I -->|maliciousness_score| H
    
    H --> J{Is Scam Detected?}
    J -->|Yes S > 0.80| K[Activate Honeypot Mode]
    J -->|No| L[Monitoring Mode]

    K --> M[Persona Engine]
    L --> M
    M -->|Dynamic System Prompt| I
    I -->|Response String| M

    M --> N[Save History to MongoDB]
    N --> O[Send 200 OK Reply via API]
    
    O --> A

    N --> P[Background Reporting Task]
    P --> Q[Calculate Engagement Duration]
    Q --> R[POST hackathon.guvi.in Webhook]
```

## Data Lifecycle & Encryption

### 1. Ingestion & Fast Pass
When the `/api/chat` route receives a message, the system immediately runs `intelligenceExtractor.js`. This extracts emails, URLs, and banking info using complex regex patterns.

### 2. Deep Evaluation (Scam Detection)
The message and its context trigger the `scamDetector.js`. We prompt the Groq LLM to return a strict JSON payload evaluating the message. If the `maliciousness_score` surpasses the 0.80 threshold or explicit fraud keywords trip the detector, the session state flips `scamDetected` to `true`.

### 3. Response Generation (Persona Engine)
Based on the `mode` ("Honeypot" or "Monitoring"), the `personaEngine.js` formulates a prompt for the LLM. 
- In **Monitoring Mode**: It issues simple fallback phrases.
- In **Honeypot Mode**: It adopts an elaborate persona, explicitly instructed to ask investigative questions and aim for 8+ turns to maximize engagement scores.

### 4. Storage & Encryption (Session Database)
Extracted intelligence and conversation history are passed to Mongoose (`models/Session.js`). 
To protect sensitive data:
- **Pre-save Middleware**: Hooks into Mongoose to automatically encrypt `emailAddresses`, `bankAccounts`, `upiIds`, `phishingLinks`, and `phoneNumbers` before they are written to disk.
- **Metrics Persistence**: The system calculates and stores `engagementDurationSeconds` in the session's metrics object, which is used for final reporting.
- **Decryption Method**: When a session is loaded back into memory for the next conversational turn, the data is decrypted for the LLM to process.

```mermaid
sequenceDiagram
    participant API as /api/chat
    participant Extractor as Intelligence Extractor
    participant DB as MongoDB (Encrypted)
    participant Persona as Persona Engine
    
    API->>Extractor: Pass Message String
    Extractor-->>API: { emails: [...], phones: [...] }
    API->>DB: Save Intelligence & Message
    Note right of DB: Data is encrypted on save()
    
    API->>DB: Fetch Decrypted Session Context
    API->>Persona: Generate Reply (Context)
    Persona-->>API: Reply String
    API->>DB: Save Reply
    API-->>API: Respond with 200 OK Status
```

## Resilience & API Rotation
The backend connects to the Groq API for LLM analysis. To mitigate hitting rate limits (e.g., HTTP 429) during heavy evaluation testing, the `llmService.js` implements **API Key Rotation**.

The system is configured via `.env` to hold multiple Groq keys. If one fails, it automatically falls back and rotates to the next available key without interrupting the end-user request.
