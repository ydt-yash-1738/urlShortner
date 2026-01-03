import express, { Request, Response } from "express";
import { redisClient, connectRedis } from "./redis";
import { encodeBase62 } from "./base62";

const app = express();
app.use(express.json());

const PORT = 3000;
const BASE_URL = "http://localhost:3000";

let counter = 1_000_000;

app.post("/api/v1/shorten", async (req: Request, res: Response) => {
    const longUrl = req.body?.longUrl;

    if (!longUrl || typeof longUrl !== "string") {
        return res.status(400).json({ error: "Invalid URL" });
    }

    try {
        new URL(longUrl);
    } catch {
        return res.status(400).json({ error: "Invalid URL" });
    }

    counter += 1;
    const shortCode = encodeBase62(counter);

    await redisClient.set(shortCode, longUrl);

    return res.status(201).json({
        shortCode,
        shortUrl: `${BASE_URL}/${shortCode}`,
        longUrl
    });
});


app.get("/:shortCode", async (req, res) => {
    const { shortCode } = req.params;

    const longUrl = await redisClient.get(shortCode);

    if (!longUrl) {
        return res.status(404).json({ error: "Short URL not found" });
    }

    return res.redirect(301, longUrl);
});

async function startServer() {
    await connectRedis();

    app.listen(PORT, () => {
        console.log(`Server running on ${BASE_URL}`);
    });
}

startServer();