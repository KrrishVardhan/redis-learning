import Redis from "ioredis";
import express from "express";

const app = express();
app.use(express.json());

const redis = new Redis("redis://localhost:6379");
function otpKey(phone) {
    return `otp:${phone}`;
}

// send otp using phone number
app.post("/otp", async (req, res) => {
    const { phone } = req.body;
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await redis.set(otpKey(phone), otp, "EX", 30);
    res.json({ message: "OTP sent", otp });
});

// verify otp
app.post("/otp/verify", async (req, res) => {
    const { phone, otp } = req.body;
    const realOtp = await redis.get(otpKey(phone));

    if (!realOtp) {
        return res.status(400).json({ message: "OTP expired or not found" });
    }

    if (realOtp != otp) {
        return res.status(400).json({ message: "Invalid OTP" });
    }

    res.json({ message: "OTP successfully verified" });
    // after verifying user we delete the OTP
    await redis.del(otpKey(phone));
})

// see the ttl of otp
app.get("/otp/:phone/ttl", async (req, res) => {
    const ttl = await redis.ttl(otpKey(req.params.phone));
    res.json({ ttl: ttl })
})

app.listen(3000, () => {
    console.log("running on http://localhost:3000");
})
