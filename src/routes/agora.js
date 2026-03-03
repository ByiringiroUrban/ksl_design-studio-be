"use strict";

const express = require("express");
const { RtcTokenBuilder, RtcRole } = require("agora-access-token");

const router = express.Router();

const APP_ID = process.env.AGORA_APP_ID;
const APP_CERTIFICATE = process.env.AGORA_APP_CERTIFICATE;

const TOKEN_EXPIRATION_SECONDS = 3600; // 1 hour

/**
 * GET /api/agora/token?channelName=xxx&uid=xxx
 * or
 * POST /api/agora/token
 * body: { channelName: string, uid?: number }
 *
 * Returns { appId, token, channelName, uid } for the client to join the RTC channel.
 * Certificate stays on server; never exposed to frontend.
 */
router.get("/token", (req, res) => {
  if (!APP_ID || !APP_CERTIFICATE) {
    return res.status(503).json({
      message: "Agora is not configured. Set AGORA_APP_ID and AGORA_APP_CERTIFICATE in .env.",
    });
  }

  const channelName = req.query.channelName || "ksl-demo";
  const uidParam = Number(req.query.uid);
  const uid = Number.isInteger(uidParam) && uidParam >= 0 ? uidParam : Math.floor(Math.random() * 1e9);
  const safeChannel = String(channelName).slice(0, 64);

  if (!safeChannel) {
    return res.status(400).json({ message: "channelName is required." });
  }

  const role = RtcRole.PUBLISHER;
  const privilegeExpiredTs = Math.floor(Date.now() / 1000) + TOKEN_EXPIRATION_SECONDS;

  try {
    const token = RtcTokenBuilder.buildTokenWithUid(
      APP_ID,
      APP_CERTIFICATE,
      safeChannel,
      uid,
      role,
      privilegeExpiredTs
    );

    return res.json({ appId: APP_ID, token, channelName: safeChannel, uid });
  } catch (err) {
    console.error("Agora token error:", err);
    return res.status(500).json({ message: "Failed to generate token." });
  }
});

router.post("/token", (req, res) => {
  if (!APP_ID || !APP_CERTIFICATE) {
    return res.status(503).json({
      message: "Agora is not configured. Set AGORA_APP_ID and AGORA_APP_CERTIFICATE in .env.",
    });
  }

  const channelName = req.body?.channelName || "ksl-demo";
  const uidParam = Number(req.body?.uid);
  const uid = Number.isInteger(uidParam) && uidParam >= 0 ? uidParam : Math.floor(Math.random() * 1e9);
  const safeChannel = String(channelName).slice(0, 64);

  if (!safeChannel) {
    return res.status(400).json({ message: "channelName is required." });
  }

  const role = RtcRole.PUBLISHER;
  const privilegeExpiredTs = Math.floor(Date.now() / 1000) + TOKEN_EXPIRATION_SECONDS;

  try {
    const token = RtcTokenBuilder.buildTokenWithUid(
      APP_ID,
      APP_CERTIFICATE,
      safeChannel,
      uid,
      role,
      privilegeExpiredTs
    );

    return res.json({ appId: APP_ID, token, channelName: safeChannel, uid });
  } catch (err) {
    console.error("Agora token error:", err);
    return res.status(500).json({ message: "Failed to generate token." });
  }
});

module.exports = router;
