const express = require('express');
const multer = require('multer');
const {
  confirmPendingAction,
  runAgentChat,
  transcribeAudio,
} = require('../services/agentService');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post('/chat', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!String(message || '').trim()) {
      return res.status(400).json({ message: 'Message is required.' });
    }

    const result = await runAgentChat(message, history);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Agent request failed.' });
  }
});

router.post('/voice', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Audio file is required.' });
    }

    const transcript = await transcribeAudio(
      req.file.buffer,
      req.file.mimetype || 'audio/webm'
    );

    if (!transcript) {
      return res
        .status(400)
        .json({ message: 'Could not transcribe audio. Please try again.' });
    }

    let history = [];
    if (req.body.history) {
      try {
        history = JSON.parse(req.body.history);
      } catch {
        history = [];
      }
    }

    const result = await runAgentChat(transcript, history);
    res.json({ transcript, ...result });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Voice command failed.' });
  }
});

router.post('/confirm', async (req, res) => {
  try {
    const { actionId } = req.body;
    if (!actionId) {
      return res.status(400).json({ message: 'actionId is required.' });
    }

    const outcome = await confirmPendingAction(actionId);
    res.json(outcome);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Could not confirm action.' });
  }
});

module.exports = router;
