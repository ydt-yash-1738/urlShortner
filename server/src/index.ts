import express, { Request, Response } from "express";
import { encodeBase62 } from "./base62";

const app = express();
app.use(express.json());

const PORT = 3000;
const BASE_URL = "http://localhost:3000";

const urlStore = new Map<string, string>();

let counter = 1_000_000;

app.post("/api/v1/shorten", (req: Request, res: Response) => {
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
    urlStore.set(shortCode, longUrl);

    return res.status(201).json({
        shortCode,
        shortUrl: `${BASE_URL}/${shortCode}`,
        longUrl
    });
});


app.get("/:shortCode", (req: Request, res: Response) => {
    const { shortCode } = req.params;

    const longUrl = urlStore.get(shortCode);

    if (!longUrl) {
        return res.status(404).json({ error: "Short URL not found" });
    }

    return res.redirect(301, longUrl);
});

app.listen(PORT, () => {
    console.log(`Server running on ${BASE_URL}`);
});
