import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON
  app.use(express.json());

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Real-world pattern for Payments (Simulation)
  app.post("/api/create-checkout-session", async (req, res) => {
    const { amount, currency, method, bookingDetails } = req.body;
    
    console.log(`Creating ${method} session for ${amount} ${currency}`);

    try {
      if (method === 'card') {
        // pattern for Stripe
        // const session = await stripe.checkout.sessions.create({...});
        return res.json({ 
          id: `cs_test_${Math.random().toString(36).substring(7)}`,
          url: `https://checkout.stripe.com/pay/simulated_session_${Date.now()}` 
        });
      } else if (method.startsWith('mobile_money')) {
        // pattern for Flutterwave
        // const response = await flw.MobileMoney.charge({...});
        const phoneNumber = method.split(':')[1] || '0770000000';
        return res.json({
          status: 'success',
          message: 'Mobile Money charge initiated',
          tx_ref: `tx_${Date.now()}`,
          customer: { phone: phoneNumber }
        });
      }
      
      res.json({ id: 'onsite_verification', status: 'pending' });
    } catch (error) {
      console.error("Payment session creation failed:", error);
      res.status(500).json({ error: "Could not create payment session" });
    }
  });

  // Example for fetching bookings server-side if needed (alternative to Firebase Client SDK)
  app.get("/api/bookings", async (req, res) => {
    // In a real production app, you might want to fetch sensitive data here
    res.json({ message: "Use Firebase Client SDK for real-time reactivity, or this API for SSR" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
