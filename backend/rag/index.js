const fs = require("fs");
const path = require("path");
const axios = require("axios");
const cosineSimilarity = require("cosine-similarity");

const DATA_PATH = path.join(__dirname, "data.txt");
const STORE_PATH = path.join(__dirname, "store.json");

// --- Split text into chunks ---
function chunkText(text) {
    // Split by '###' headers but keep the headers in the chunks
    const chunks = text.split(/(?=### )/).filter(c => c.trim().length > 0);
    return chunks.map(chunk => chunk.trim());
}

// --- Create embeddings using Ollama ---
async function embed(text) {
    const res = await axios.post("http://localhost:11434/api/embeddings", {
        model: "nomic-embed-text",
        prompt: text,
    });
    return res.data.embedding;
}

// --- Build vector store (run once) ---
async function buildStore() {
    const text = fs.readFileSync(DATA_PATH, "utf8");
    const chunks = chunkText(text);

    const store = [];
    for (const chunk of chunks) {
        const embedding = await embed(chunk);
        store.push({ chunk, embedding });
    }

    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
    console.log("✅ RAG store built");
}

// --- Search relevant content ---
async function search(query) {
    if (!fs.existsSync(STORE_PATH)) {
        console.error("❌ RAG store not found. Please run 'node rag/build.js' first.");
        return { context: null, score: 0 };
    }
    const store = JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
    const queryEmbedding = await embed(query);

    const scored = store.map(item => ({
        chunk: item.chunk,
        score: cosineSimilarity(queryEmbedding, item.embedding),
    }));

    // Sort by score descending
    const results = scored.sort((a, b) => b.score - a.score);

    // Keep top 3 results that have a reasonable score
    const topResults = results.filter(r => r.score > 0.2).slice(0, 3);

    if (topResults.length === 0) {
        return { context: null, score: 0 };
    }

    // Combine chunks into a single context string
    const combinedContext = topResults.map(r => r.chunk).join("\n\n");
    const bestScore = topResults[0].score;

    return {
        context: combinedContext,
        score: bestScore
    };
}

module.exports = { buildStore, search };
