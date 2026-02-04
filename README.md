# Ollama Chatbot

A conversational AI chatbot built with Ollama and Retrieval Augmented Generation (RAG) for context-aware responses about Nichi-In.

## Project Overview

This project combines a backend API server with a frontend web interface to create an intelligent chatbot that leverages:
- **Ollama**: Local language model inference using the Phi-3 model
- **RAG (Retrieval Augmented Generation)**: Semantic search to provide context-aware responses
- **Express.js**: RESTful API backend
- **Web Frontend**: Simple HTML interface for user interaction

## Project Structure

```
ollama-chatbot/
├── Modelfile                    # Ollama model configuration
├── README.md                    # This file
├── backend/
│   ├── package.json             # Node.js dependencies
│   ├── server.js                # Express API server
│   ├── log.txt                  # Server logs
│   ├── models.txt               # Available models list
│   └── rag/
│       ├── index.js             # RAG search implementation
│       ├── build.js             # Vector store builder
│       ├── crawl.js             # Web crawler for data collection
│       ├── data.txt             # Source data for embeddings
│       └── store.json           # Semantic search index
└── frontend/
    └── index.html               # Web UI
```

## Features

- **Conversational Memory**: Maintains conversation history per session
- **Semantic Search**: RAG-based context retrieval for accurate responses
- **Session Management**: Independent conversations for different users
- **CORS Enabled**: Cross-origin requests supported
- **Cached Queries**: Semantic search results cached for consistency
- **Web Interface**: Simple HTML-based frontend

## Prerequisites

- [Node.js](https://nodejs.org/) (v14 or higher)
- [Ollama](https://ollama.ai/) installed and running
- Phi-3 or compatible model available in Ollama

## Installation

1. **Clone or navigate to the project directory**
   ```bash
   cd ollama-chatbot
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Ensure Ollama is running**
   ```bash
   ollama serve
   ```

4. **Pull the required model** (in another terminal)
   ```bash
   ollama pull phi3
   ```

## Usage

### Start the Backend Server

```bash
cd backend
node server.js
```

The server will start on `http://localhost:5002`

### Access the Frontend

Open `frontend/index.html` in your web browser, or serve it with a local server:

```bash
# Using Python 3
python -m http.server 8000

# Using Node.js (http-server)
npx http-server
```

Then navigate to the appropriate localhost URL in your browser.

## API Endpoints

### `GET /`
Health check endpoint.
- **Response**: "Chatbot backend is running"

### `POST /chat`
Send a message and get a response.
- **Body**: 
  ```json
  {
    "message": "Your question here",
    "sessionId": "optional-session-id"
  }
  ```
- **Response**: 
  ```json
  {
    "reply": "Chatbot response"
  }
  ```

### `POST /clear-history`
Clear conversation history for a session.
- **Body**: 
  ```json
  {
    "sessionId": "optional-session-id"
  }
  ```

## Configuration

### Modelfile
The `Modelfile` defines the Ollama model behavior:
- Uses Phi-3 as the base model
- System prompt instructs the chatbot to provide application-specific information
- Prevents hallucination by acknowledging when information is unavailable

## Dependencies

### Backend
- **express**: Web framework
- **axios**: HTTP client
- **cors**: Cross-Origin Resource Sharing middleware
- **cheerio**: Web scraping for RAG data collection
- **cosine-similarity**: Semantic similarity calculation

## How RAG Works

1. **Data Collection**: The `crawl.js` script collects information from web sources
2. **Indexing**: `build.js` creates semantic embeddings and stores them in `store.json`
3. **Query Processing**: When a user asks a question, `index.js` performs semantic search
4. **Context Augmentation**: Retrieved documents augment the prompt sent to the language model
5. **Response**: Ollama generates a response based on the context and conversation history

## Development

### Building the RAG Index

```bash
cd backend/rag
node build.js
```

### Crawling New Data

Update the crawl.js configuration and run:

```bash
cd backend/rag
node crawl.js
```

## Troubleshooting

- **Port already in use**: Change the `PORT` variable in `server.js`
- **Ollama connection error**: Ensure Ollama is running (`ollama serve`)
- **Model not found**: Pull the model with `ollama pull phi3`
- **CORS errors**: Verify CORS middleware is enabled in `server.js`

## Future Improvements

- Add user authentication
- Implement conversation export/import
- Add support for multiple models
- Enhance RAG with vector databases (Pinecone, Weaviate)
- Add monitoring and analytics
- Implement rate limiting

## License

ISC

## Support

For issues and questions, please check the project logs in `backend/log.txt`
