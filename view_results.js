const mongoose = require('mongoose');
const Session = require('./models/Session');
require('dotenv').config();

const viewResults = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/honeypot');
        console.log('Connected to MongoDB.\n');

        const sessions = await Session.find({ scamDetected: true }).sort({ createdAt: -1 });

        if (sessions.length === 0) {
            console.log('No scam sessions found yet.');
        } else {
            sessions.forEach(s => {
                s.decryptData(); // Decrypt before showing
                console.log(`-------------------------------------------------`);
                console.log(`Session ID: ${s.sessionId}`);
                console.log(`Time: ${s.createdAt.toLocaleString()}`);
                console.log(`Scam Score: ${s.metrics.score}`);
                console.log(`Reason: ${s.metrics.reason}`);
                console.log(`Engagement Duration: ${s.metrics.engagementDurationSeconds || 0} seconds`);
                console.log(`Messages Exchanged: ${s.conversationHistory.length}`);
                console.log(`Agent Notes: ${s.agentNotes}`);
                console.log(`\nExtracted Intelligence:`);
                console.log(`- Bank Accounts:  ${s.extractedIntelligence.bankAccounts.join(', ') || 'None'}`);
                console.log(`- UPI IDs:       ${s.extractedIntelligence.upiIds.join(', ') || 'None'}`);
                console.log(`- Phones:        ${s.extractedIntelligence.phoneNumbers.join(', ') || 'None'}`);
                console.log(`- Emails:        ${s.extractedIntelligence.emailAddresses.join(', ') || 'None'}`);
                console.log(`- Phishing Links: ${s.extractedIntelligence.phishingLinks.join(', ') || 'None'}`);
                console.log(`-------------------------------------------------\n`);
            });
        }

        await mongoose.connection.close();
    } catch (err) {
        console.error('Error:', err.message);
    }
};

viewResults();
