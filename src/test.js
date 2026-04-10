/**
 * LLM Gateway Test Script
 * Run with: node src/test.js
 */

const BASE_URL = "http://localhost:3000";

async function test(endpoint, method = "GET", body = null) {
  const options = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  
  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, options);
    const data = await res.json();
    console.log(`\n✅ ${method} ${endpoint} (${res.status})`);
    console.log(JSON.stringify(data, null, 2).substring(0, 500));
    return data;
  } catch (err) {
    console.log(`\n❌ ${method} ${endpoint} FAILED`);
    console.log(err.message);
    return null;
  }
}

async function runTests() {
  console.log("🧪 LLM Gateway Test Suite\n");
  console.log("=" .repeat(50));

  // Test 1: Health check
  await test("/health");

  // Test 2: Get available models
  await test("/llm/models");

  // Test 3: Get budget status
  await test("/llm/budget");

  // Test 4: Get cache stats
  await test("/llm/cache/stats");

  // Test 5: Simple task (should use cheap model)
  console.log("\n" + "=".repeat(50));
  console.log("📝 Testing simple task (cheap tier)...");
  await test("/llm", "POST", {
    task: "What is 2+2?",
    cache: false,
    stream: false,
  });

  // Test 6: Medium task (should use mid tier)
  console.log("\n" + "=".repeat(50));
  console.log("📝 Testing medium task (mid tier)...");
  await test("/llm", "POST", {
    task: "Refactor this code to use async/await instead of promises: function getData() { return fetch('/api').then(r => r.json()).then(d => console.log(d)); }",
    cache: false,
    stream: false,
  });

  // Test 7: Complex task (should use expensive tier)
  console.log("\n" + "=".repeat(50));
  console.log("📝 Testing complex task (expensive tier)...");
  await test("/llm", "POST", {
    task: "Design a comprehensive architecture for a production-ready microservices system with event sourcing, CQRS, and distributed tracing.",
    cache: false,
    stream: false,
  });

  // Test 8: Budget exceeded simulation
  console.log("\n" + "=".repeat(50));
  console.log("💰 Checking budget status after tests...");
  await test("/llm/budget");

  console.log("\n" + "=".repeat(50));
  console.log("✅ All tests completed!\n");
}

// Run tests
runTests().catch(console.error);
