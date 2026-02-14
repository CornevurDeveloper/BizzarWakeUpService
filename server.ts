
import express from "express";
import cron from "node-cron";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(express.json());

// -----------------------------------------------------------------------------
// 1. Endpoints
// -----------------------------------------------------------------------------

// Health Check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.head("/health", (req, res) => {
  res.status(200).end();
});

// BTC Price Simulation
app.get("/btc-price", (req, res) => {
  const min = 1000;
  const max = 100000;
  const btcPrice = Math.floor(Math.random() * (max - min + 1)) + min;
  res.json({ btcPrice });
});

app.get("/", (req, res) => {
  res.send("Bizzar Cron Wake-Up Service (Node.js)");
});

// -----------------------------------------------------------------------------
// 2. Helpers
// -----------------------------------------------------------------------------

async function runTask(serviceName: string, baseUrl: string, taskEndpoint: string) {
  const url = `${baseUrl}${taskEndpoint}`;
  console.log(`[TASK] 🚀 ${serviceName}${taskEndpoint}`);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.SECRET_TOKEN}`,
        "Content-Type": "application/json"
      }
    });

    if (response.ok) {
      console.log(`✅ [TASK] ${serviceName}${taskEndpoint} ok`);
    } else if (response.status === 409) {
      console.warn(`⚠️ [TASK] ${serviceName}${taskEndpoint} busy (409)`);
    } else if (response.status === 403) {
      console.error(`❌ [TASK] ${serviceName}${taskEndpoint} forbidden (403)`);
    } else {
      console.error(`❌ [TASK] ${serviceName}${taskEndpoint}: ${response.status}`);
    }
  } catch (error) {
    if (error instanceof Error) {
      console.error(`❌ [TASK] ${serviceName}${taskEndpoint}: ${error.message}`);
    } else {
      console.error(`❌ [TASK] ${serviceName}${taskEndpoint}: Unknown error`);
    }
  }
}

// -----------------------------------------------------------------------------
// 3. Cron Jobs
// -----------------------------------------------------------------------------

const BIZZAR_URL = process.env.BIZZAR_KLINE_DATA_URL;

if (BIZZAR_URL) {
  console.log("✅ BIZZAR_URL loaded");

  // 4h Job (BIZZAR): 04:00, 12:00, 20:00
  cron.schedule("0 4,12,20 * * *", async () => {
    await runTask("BIZZAR", BIZZAR_URL, "/api/jobs/run/4h");
  }, {
    timezone: "UTC" // Explicitly setting UTC for consistency with Deno Deploy if needed, or system default. 
    // Render usually runs in UTC. 
  });
  console.log("⏰ 4h Job scheduled (04:00, 12:00, 20:00 UTC)");

  // 8h Job (BIZZAR): 00:00, 08:00, 16:00
  cron.schedule("0 0,8,16 * * *", async () => {
    await runTask("BIZZAR", BIZZAR_URL, "/api/jobs/run/8h");
  }, {
    timezone: "UTC"
  });
  console.log("⏰ 8h Job scheduled (00:00, 08:00, 16:00 UTC)");

} else {
  console.warn("⚠️ BIZZAR_KLINE_DATA_URL not set. Cron jobs skipped.");
}

// -----------------------------------------------------------------------------
// 4. Start Server
// -----------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
