const express = require("express");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { protect } = require("../middleware/auth");
const { generateOTP, sendOTPEmail } = require("../config/mailer");

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

const publicUser = (u) => ({
  _id: u._id,
  name: u.name,
  username: u.username,
  email: u.email,
  phone: u.phone,
  avatar: u.avatar,
  bio: u.bio,
  status: u.status,
  isVerified: u.isVerified,
  privacy: u.privacy,
});

const issueAndSendOTP = async (user) => {
  const otp = generateOTP();
  user.otpHash = await bcrypt.hash(otp, 10);
  user.otpExpires = new Date(Date.now() + OTP_TTL_MS);
  await user.save();
  await sendOTPEmail(user.email, otp, user.name);
};

// @route  POST /api/auth/signup
// Creates an unverified account, emails an OTP, and does NOT log the user in yet.
// The client must call /verify-otp to receive a token.
router.post("/signup", async (req, res) => {
  try {
    const { name, username, email, phone, password } = req.body;
    if (!name || !username || !email || !password) {
      return res.status(400).json({ message: "Please fill all required fields" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username)) {
      return res.status(400).json({ message: "Username must be 3-20 characters (letters, numbers, _ or .)" });
    }

    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) return res.status(400).json({ message: "Email already registered" });

    const existingUsername = await User.findOne({ username: username.toLowerCase() });
    if (existingUsername) return res.status(400).json({ message: "Username already taken" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      phone: phone || null,
      password: hashedPassword,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
    });

    await issueAndSendOTP(user);

    res.status(201).json({
      message: "Account created. We've emailed you a 6-digit verification code.",
      needsVerification: true,
      email: user.email,
    });
  } catch (err) {
    res.status(500).json({ message: "Signup failed", error: err.message });
  }
});

// @route  POST /api/auth/verify-otp
// body: { email, otp } -- verifies the emailed code and logs the user in
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: "Email and code are required" });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !user.otpHash || !user.otpExpires) {
      return res.status(400).json({ message: "No pending verification for this email" });
    }
    if (user.otpExpires < new Date()) {
      return res.status(400).json({ message: "Code expired, please request a new one" });
    }

    const match = await bcrypt.compare(otp, user.otpHash);
    if (!match) return res.status(400).json({ message: "Incorrect code" });

    user.isVerified = true;
    user.otpHash = null;
    user.otpExpires = null;
    user.status = "online";
    await user.save();

    res.json({ user: publicUser(user), token: generateToken(user._id) });
  } catch (err) {
    res.status(500).json({ message: "Verification failed", error: err.message });
  }
});

// @route  POST /api/auth/resend-otp
// body: { email }
router.post("/resend-otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: "No account found for this email" });
    if (user.isVerified) return res.status(400).json({ message: "This account is already verified" });

    await issueAndSendOTP(user);
    res.json({ message: "A new code has been sent to your email" });
  } catch (err) {
    res.status(500).json({ message: "Could not resend code", error: err.message });
  }
});

// @route  POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() });
    if (!user || !user.password) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Invalid email or password" });

    if (!user.isVerified) {
      // Resend a fresh code so they can verify right away from the login screen.
      await issueAndSendOTP(user);
      return res.status(403).json({
        message: "Please verify your email first. We've sent a new code.",
        needsVerification: true,
        email: user.email,
      });
    }

    user.status = "online";
    await user.save();

    res.json({ user: publicUser(user), token: generateToken(user._id) });
  } catch (err) {
    res.status(500).json({ message: "Login failed", error: err.message });
  }
});

// @route  POST /api/auth/google
// body: { credential } -- the ID token returned by Google Identity Services on the frontend
router.post("/google", async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ message: "Missing Google credential" });

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();

    let user = await User.findOne({ email: payload.email.toLowerCase() });
    if (!user) {
      const baseUsername = payload.email.split("@")[0].toLowerCase().replace(/[^a-z0-9_.]/g, "");
      let username = baseUsername || `user${Date.now()}`;
      let suffix = 0;
      while (await User.findOne({ username })) {
        suffix += 1;
        username = `${baseUsername}${suffix}`;
      }

      user = await User.create({
        name: payload.name,
        username,
        email: payload.email.toLowerCase(),
        googleId: payload.sub,
        avatar: payload.picture,
        isVerified: true, // Google already verified this email address
      });
    }

    user.status = "online";
    await user.save();

    res.json({ user: publicUser(user), token: generateToken(user._id) });
  } catch (err) {
    res.status(401).json({ message: "Google login failed", error: err.message });
  }
});

// @route  GET /api/auth/me
router.get("/me", protect, async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// @route  PUT /api/auth/change-password
// body: { currentPassword, newPassword }
router.put("/change-password", protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Both current and new password are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.user._id);
    if (!user.password) {
      return res.status(400).json({ message: "This account signed up with Google and has no password set" });
    }

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(400).json({ message: "Current password is incorrect" });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    res.status(500).json({ message: "Could not change password", error: err.message });
  }
});

module.exports = router;
