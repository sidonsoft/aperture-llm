# 🚀 Quick Start Guide

## 1. Configure API Keys

Edit `.env` file:

```bash
cd /Users/burnz/llm-gateway
nano .env
```

Add your API keys:
```
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
DAILY_BUDGET=50
```

## 2. Start Redis

```bash
# Check if Redis is running
redis-cli ping

# If not running, start it:
brew services start redis

# Or with Docker:
docker run -d -p 6379:6379 redis:latest
```

## 3. Start the Gateway

```bash
npm start
```

You should see:
```
╔══════════════════════════════════════════════════════════╗
║           🚀 LLM Gateway (Production)                    ║
╠══════════════════════════════════════════════════════════╣
║  Server: http://localhost:3000                          
║  Redis: redis://localhost:6379
║  Budget: $50/day
╚══════════════════════════════════════════════════════════╝
```

## 4. Test It

```bash
# Health check
curl http://localhost:3000/health

# Get models
curl http://localhost:3000/llm/models

# Simple task (cheap tier)
curl -X POST http://localhost:3000/llm \
  -H "Content-Type: application/json" \
  -d '{"task":"What is 2+2?","stream":false}'

# Complex task (expensive tier)
curl -X POST http://localhost:3000/llm \
  -H "Content-Type: application/json" \
  -d '{"task":"Design a comprehensive microservices architecture","stream":false}'

# Check budget
curl http://localhost:3000/llm/budget
```

## 5. Run Full Test Suite

```bash
npm test
```

## Example: Streaming Response

```bash
curl -X POST http://localhost:3000/llm \
  -H "Content-Type: application/json" \
  -d '{"task":"Explain quantum computing in 2 sentences","stream":true}'
```

Output:
```
data: {"content":"Quantum"}
data: {"content":" computing"}
data: {"content":" uses"}
data: {"content":" quantum"}
data: {"content":" mechanics"}
data: {"content":" principles"}
data: {"content":" like"}
data: {"content":" superposition"}
data: {"content":" and"}
data: {"content":" entanglement"}
data: {"content":" to"}
data: {"content":" process"}
data: {"content":" information"}
data: [DONE]
```

## Integration with Pi Agent

Add to your Pi agent configuration:

```javascript
// Call the gateway instead of direct API
const response = await fetch('http://localhost:3000/llm', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    task: 'Your task here',
    context: 'Optional context',
    stream: true,
  }),
});
```

## Next Steps

1. ✅ Configure API keys in `.env`
2. ✅ Start Redis
3. ✅ Run `npm start`
4. ✅ Test with `curl` or `npm test`
5. ✅ Integrate with your agents

---

For full documentation, see [README.md](./README.md)
