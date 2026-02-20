# Honeypot API

## Description
HoneyPot AI is an autonomous, agentic scam detection system and honeypot backend designed for the India AI Impact Buildathon. It acts as a realistic user persona to engage scammers, keep them talking for as many turns as possible, and continuously extract actionable intelligence (such as bank accounts, UPI IDs, emails, and phishing links) using a hybrid approach of regex heuristics and LLM semantic analysis.

## Tech Stack
- **Language/Framework**: Node.js / Express.js
- **Database**: MongoDB (Mongoose)
- **Key libraries**: `axios`, `express`, `mongoose`, `dotenv`, `cors`, `chalk`, `inquirer` (for CLI testing)
- **LLM/AI models used**: Groq API (`llama-3.1-8b-instant`)

## Setup Instructions
1. **Clone the repository**
   ```bash
   git clone <your-repository-url>
   cd <repository-directory>
   ```
2. **Install dependencies**
   ```bash
   npm install
   ```
3. **Set environment variables**
   Create a `.env` file in the root directory:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/honeypot
   GROQ_API_KEY_1=your_first_groq_api_key
   GROQ_API_KEY_2=your_second_groq_api_key
   GROQ_API_KEY_3=your_third_groq_api_key
   ```
3. **Start the application**
   ```bash
   npm start
   ```
   *Note: To test the application locally in the terminal, you can run `node cli.js`.*

4. **View Extracted Results**
   To view the decrypted intelligence from the database, run:
   ```bash
   node view_results.js
   ```

## API Endpoint
- **URL**: `https://<your-deployed-url.com>/api/chat`
- **Method**: POST
- **Authentication**: `x-api-key` header (Default: `GUVI_SECRET_KEY`)

## Approach

### How we detect scams
We use a **Hybrid Detection System**:
1. **Regex & Heuristics (Fast Pass)**: Scans incoming messages for known phishing links, bank accounts, UPI IDs, emails, phone numbers, and suspicious keywords (e.g., "urgent", "blocked", "otp").
2. **LLM Semantic Analysis (Deep Pass)**: Uses Groq (`llama-3.1-8b-instant`) to evaluate the conversation history and the latest message against a detailed rubric. It outputs a `maliciousness_score` (0 to 1). If the score is >= 0.80 or specifically flagged, the honeypot activates.

### How we extract intelligence
Intelligence is extracted continuously during every turn of the conversation. 
- We use comprehensive regular expressions and LLM extraction to pull **Bank Accounts**, **UPI IDs**, **Phishing Links**, **Phone Numbers**, and **Email Addresses**. 
- Extracted intelligence is stored securely in MongoDB (encrypted at rest) and aggregated over the entire session.
- Once the session concludes, all deduplicated intelligence is compiled and sent to the evaluation webhook.

### How we maintain engagement
Our persona engine is designed to maximize engagement duration and turn count (aiming for 8+ turns).
- **Persona**: A versatile Indian user (30-50yo) who acts helpful but technically slow and confused.
- **Strategy**: The LLM is explicitly prompted to **ALWAYS ask an investigative question** (e.g., "What is your employee ID?", "Which branch are you calling from?").
- It references red flags from previous messages to seem authentic and asks for clarification, buying time and keeping the scammer on the hook.
