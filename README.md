# 🚀 LLM Gateway (Production)

Production-ready LLM gateway service with Redis caching, streaming responses, and intelligent multi-provider routing.

## ✨ Features

- **Redis Caching** - 24h TTL, automatic cache invalidation
- **Streaming Responses** - Server-Sent Events (SSE) for real-time output
- **Smart Routing** - Cost-aware model selection based on task complexity
- **Multi-Provider** - OpenAI + Anthropic support with failover
- **Budget Control** - Daily spending limits with automatic downgrades
- **Token Tracking** - Real-time usage analytics and cost estimation

## 🏗️ Architecture

```
Agents/Clients
     ↓
LLM Gateway (Express)
├── Task Classifier (cheap/mid/expensive)
├── Model Router (cost-aware)
├── Budget Manager (daily limits)
├── Redis Cache (24h TTL)
├── Streaming Handler (SSE)
└── Provider Adapters
    ├── OpenAI (gpt-4o-mini, gpt-4-turbo)
    └── Anthropic (claude-3-haiku, claude-3-sonnet)
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd llm-gateway
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your API keys
```

### 3. Start Redis

```bash
# macOS (with Homebrew)
brew services start redis

# Or use Docker
docker run -d -p 6379:6379 redis:latest
```

### 4. Run Server

```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

Server runs on `http://localhost:3000`

## 📡 API Reference

### POST /llm

Main LLM endpoint for task processing.

**Request:**
```json
{
  "task": "What is the capital of France?",
  "context": "You are a helpful assistant.",
  "stream": true,
  "cache": true,
  "tier": "cheap"
}
```

**Response (streaming):**
```
data: {"content":"The"}
data: {"content":" capital"}
data: {"content":" of"}
data: {"content":" France"}
data: {"content":" is"}
data: {"content":" Paris"}
data: [DONE]
```

**Response (non-streaming):**
```json
{
  "cached": false,
  "text": "The capital of France is Paris.",
  "model": "gpt-4o-mini",
  "tier": "cheap",
  "usage": { "total_tokens": 15 },
  "cost": 0.000002,
  "responseTime": 234
}
```

### GET /llm/models

List available models and provider status.

### GET /llm/budget

Get current budget status and usage.

### GET /llm/cache/stats

Get Redis cache statistics.

### GET /health

Health check endpoint.

### GET /stats

Comprehensive system stats (budget + cache + providers).

## 🎯 Task Classification

Tasks are automatically classified into tiers:

| Tier | Model | Use Case | Cost |
|------|-------|----------|------|
| **cheap** | gpt-4o-mini | Simple Q&A, short tasks | $ |
| **mid** | claude-3-sonnet | Refactoring, analysis | $$ |
| **expensive** | gpt-4-turbo | Architecture, complex design | $$$ |

**Classification keywords:**
- **Expensive**: "architecture", "design system", "comprehensive", "production-ready"
- **Mid**: "refactor", "optimize", "implement", "analyze", "debug"
- **Cheap**: Everything else (especially <200 chars)

## 💰 Budget Control

Set daily spending limit in `.env`:

```
DAILY_BUDGET=50
```

**Behavior:**
- <80% budget: Normal routing
- 80-99% budget: Downgrade to cheap model
- 100% budget: Reject requests (429)

**Check usage:**
```bash
curl http://localhost:3000/llm/budget
```

## 🧪 Testing

```bash
# Run test suite
npm test

# Manual tests
curl http://localhost:3000/health
curl http://localhost:3000/llm/models
curl http://localhost:3000/llm/budget
```

## 📊 Monitoring

### Cache Hit Rate

```bash
curl http://localhost:3000/llm/cache/stats
```

Target: ≥60% after warmup

### Token Usage

Logged per request:
```
[Tokens] gpt-4o-mini: 45→120 ($0.000024)
```

### Budget Tracking

```bash
curl http://localhost:3000/stats
```

## 🔧 Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3000 | Server port |
| `REDIS_URL` | redis://localhost:6379 | Redis connection |
| `OPENAI_API_KEY` | - | OpenAI API key |
| `ANTHROPIC_API_KEY` | - | Anthropic API key |
| `DAILY_BUDGET` | 50 | Daily spend limit (USD) |
| `CHEAP_MODEL` | gpt-4o-mini | Override cheap tier model |
| `MID_MODEL` | claude-3-sonnet | Override mid tier model |
| `EXPENSIVE_MODEL` | gpt-4-turbo | Override expensive tier model |

### Model Overrides

Customize routing in `.env`:

```
CHEAP_MODEL=gpt-3.5-turbo
MID_MODEL=claude-3-haiku
EXPENSIVE_MODEL=gpt-4o
```

## 🔄 Retry & Escalation

If a request fails:
1. Retry once with same model
2. Escalate to next tier (cheap→mid→expensive)
3. Return error if all retries fail

## 📁 Project Structure

```
llm-gateway/
├── src/
│   ├── server.js           # Entry point
│   ├── routes/
│   │   └── llm.js          # Main routes
│   ├── core/
│   │   ├── classifier.js   # Task classification
│   │   ├── router.js       # Model routing
│   │   └── budget.js       # Budget management
│   ├── cache/
│   │   ├── redisClient.js  # Redis connection
│   │   └── cache.js        # Cache operations
│   ├── providers/
│   │   ├── openai.js       # OpenAI adapter
│   │   └── anthropic.js    # Anthropic adapter
│   ├── streaming/
│   │   └── streamHandler.js # Streaming logic
│   └── utils/
│       ├── hash.js         # Hashing utilities
│       ├── normalize.js    # Text normalization
│       └── tokenEstimate.js # Token estimation
├── .env                    # Environment config
├── .env.example            # Example config
├── package.json
└── README.md
```

## 🎯 Success Metrics

- ✅ ≥60% cache hit rate (after warmup)
- ✅ ≥70% requests use cheap/mid models
- ✅ ≥80% reduction in token cost vs direct API calls
- ✅ <500ms response time for cached requests
- ✅ <5s response time for new requests

## 🛠️ Troubleshooting

### Redis Connection Failed
```bash
# Check Redis is running
redis-cli ping

# Should return: PONG
```

### API Key Errors
```bash
# Verify keys in .env
cat .env | grep API_KEY

# Test provider status
curl http://localhost:3000/llm/models
```

### Budget Exceeded
```bash
# Check current usage
curl http://localhost:3000/llm/budget

# Reset usage (admin)
# Restart server or manually clear Redis key
```

## 📝 License

MIT
