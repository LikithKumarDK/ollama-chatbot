const express = require("express");
const axios = require("axios");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const { search } = require("./rag/index");

const app = express();
const PORT = 5002;

app.use(cors());
app.use(express.json());

// Memory storage
const conversations = {};
const queryCache = {}; // Stores semantic results for consistency

const NO_INFO_REPLY = "I'm sorry, I don't have information about that. If you have any other questions about Nichi-In, please let me know. Otherwise, have a great day! 👋";

// Health check
app.get("/", (req, res) => {
    res.send("Chatbot backend is running");
});

// Clear conversation history
app.post("/clear-history", (req, res) => {
    const { sessionId = "default" } = req.body;
    if (conversations[sessionId]) {
        delete conversations[sessionId];
        console.log(`🧹 History cleared for session: ${sessionId}`);
    }
    res.json({ success: true, message: "History cleared successfully" });
});

app.post("/chat", async (req, res) => {
    console.log("📩 Request received:", req.body);
    const { message: userMessage, sessionId = "default" } = req.body;

    if (!userMessage) {
        return res.status(400).json({ error: "Message is required" });
    }

    if (!conversations[sessionId]) {
        conversations[sessionId] = [];
    }

    const cleanQuery = userMessage.toLowerCase().trim();

    // 1️⃣ CHECK CACHE
    if (queryCache[cleanQuery]) {
        console.log("🚀 Cache Hit");
        return sendResponse(res, sessionId, userMessage, queryCache[cleanQuery]);
    }

    try {
        console.log(`💬 User: ${userMessage}`);
        const DATA_PATH = path.join(__dirname, "rag", "data.txt");
        const fullContent = fs.readFileSync(DATA_PATH, "utf8");

        // 1️⃣ FAST PATH: Explicit Greetings/Bye (Verbatim)
        const greetingKeywords = ["hi", "hello", "hey", "morning", "good morning", "good afternoon", "good evening"];
        const lowQuery = cleanQuery.toLowerCase();
        if (greetingKeywords.some(kw => lowQuery === kw || lowQuery.startsWith(kw + " "))) {
            console.log("⚡ Fast Path: Greeting");
            const reply = fullContent.split("### GREETING")[1]?.split("###")[0]?.trim();
            if (reply) return sendResponse(res, sessionId, userMessage, reply);
        }
        if (lowQuery.includes("bye") || lowQuery.includes("goodbye") || lowQuery === "thanks" || lowQuery === "thank you") {
            console.log("⚡ Fast Path: Goodbye/Thanks");
            const section = (lowQuery.includes("thank")) ? "### THANK_YOU" : "### GOODBYE";
            const reply = fullContent.split(section)[1]?.split("###")[0]?.trim();
            if (reply) return sendResponse(res, sessionId, userMessage, reply);
        }

        // 2️⃣ KNOWLEDGE RETRIEVAL
        console.log("🔎 Searching knowledge base...");
        const { context, score } = await search(userMessage);

        // 3️⃣ AI PATH: Let the AI decide and convey "properly"
        console.log("🤖 AI Path: Processing...");
        const systemPrompt = `
You are the Nichi-In AI Assistant. 

CONTEXT:
${context || "No information found."}

STRICT OPERATING RULES:
1. If the user's question is answered in the CONTEXT above, you MUST provide that answer as a CHARACTER-ACCURATE VERBATIM COPY. Do not change a single word or punctuation. Provide ONLY the text from the segment.
2. If the user asks for information NOT present in the context (like celebrities, general facts, or things unrelated to Nichi-In), conversationally and politely explain that you are a dedicated Nichi-In assistant and you don't have information about that. Do not use your internal knowledge.
3. If the user asks who you are, use the ### COMPANY_INFO section verbatim. 
`;

        const messages = [
            { role: "system", content: systemPrompt },
            ...conversations[sessionId].slice(-6),
            { role: "user", content: userMessage }
        ];

        const ollamaResponse = await axios.post(
            "http://localhost:11434/api/chat",
            {
                model: "phi3",
                options: { temperature: 0, seed: 42 },
                messages: messages,
                stream: false,
            }
        );

        let reply = ollamaResponse.data?.message?.content?.trim() || NO_INFO_REPLY;
        return sendResponse(res, sessionId, userMessage, reply);

    } catch (error) {
        console.error("❌ Error:", error.response?.data || error.message);
        res.status(500).json({ error: "AI processing failed" });
    }
});

function sendResponse(res, sessionId, userMessage, reply) {
    const cleanQuery = userMessage.toLowerCase().trim();
    queryCache[cleanQuery] = reply;
    conversations[sessionId].push({ role: "user", content: userMessage });
    conversations[sessionId].push({ role: "assistant", content: reply });

    if (conversations[sessionId].length > 20) {
        conversations[sessionId] = conversations[sessionId].slice(-20);
    }

    return res.json({ reply });
}

app.listen(PORT, () => {
    console.log(`Backend running at http://localhost:${PORT}`);
});
