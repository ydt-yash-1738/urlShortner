import express, { Request, Response } from "express";
import "dotenv/config";
import { redisClient, connectRedis } from "./redis";
import { cassandraClient, connectCassandra } from "./cassandra";
import { connectZooKeeper } from "./zookeeper";
import { allocateIdRange } from "./idRange";
import { encodeBase62 } from "./base62";

const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT || 3000);
const BASE_URL = process.env.BASE_URL!;

let currentId = 0;
let maxId = 0;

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

    if (currentId > maxId) {
        return res.status(503).json({ error: "ID range exhausted" });
    }

    const shortCode = encodeBase62(currentId);
    currentId += 1;

    await cassandraClient.execute(
        `INSERT INTO url_mapping (short_code, long_url, created_at)
         VALUES (?, ?, ?)`,
        [shortCode, longUrl, new Date()],
        { prepare: true }
    );

    await redisClient.set(shortCode, longUrl);

    return res.status(201).json({
        shortCode,
        shortUrl: `${BASE_URL}/${shortCode}`,
        longUrl
    });
});


app.get("/:shortCode", async (req, res) => {
    const { shortCode } = req.params;

    let longUrl: string | null = await redisClient.get(shortCode);

    if (!longUrl) {
        const result = await cassandraClient.execute(
            `SELECT long_url FROM url_mapping WHERE short_code = ?`,
            [shortCode],
            { prepare: true }
        );

        if (result.rowLength === 0) {
            return res.status(404).json({ error: "Short URL not found" });
        }

        longUrl = result.rows[0].long_url as string;

        await redisClient.set(shortCode, longUrl);
    }

    if (!longUrl) {
        return res.status(500).json({ error: "Unexpected null URL" });
    }

    return res.redirect(301, longUrl);
});

async function startServer() {
    await connectRedis();
    await connectCassandra();
    await connectZooKeeper();

    const range = await allocateIdRange();
    currentId = range.start;
    maxId = range.end;

    console.log(`Allocated ID range: ${currentId} → ${maxId}`);

    app.listen(PORT, () => {
        console.log(`Server running on ${BASE_URL}`);
    });
}

startServer();