const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const { pool } = require('../db');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

function boundingBox(coordinates) {
  const xs = coordinates.map((p) => p.x);
  const ys = coordinates.map((p) => p.y);
  const left = Math.round(Math.min(...xs));
  const top = Math.round(Math.min(...ys));
  const width = Math.round(Math.max(...xs) - left);
  const height = Math.round(Math.max(...ys) - top);
  return { left, top, width, height };
}


router.post('/preview', upload.single('image'), async (req, res) => {
  try {
    const coordinates = JSON.parse(req.body.coordinates);
    if (!coordinates || coordinates.length < 3) {
      return res.status(400).json({ error: 'At least 3 coordinates required' });
    }

    const image = sharp(req.file.buffer);
    const metadata = await image.metadata();

    const { left, top, width, height } = boundingBox(coordinates);

    const previewWidth = Math.max(1, Math.round(metadata.width * 0.05));
    const previewHeight = Math.max(1, Math.round(metadata.height * 0.05));

    const result = await image
      .extract({ left, top, width, height })
      .resize(previewWidth, previewHeight)
      .png()
      .toBuffer();

    res.set('Content-Type', 'image/png');
    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate preview' });
  }
});


router.post('/generate', upload.single('image'), async (req, res) => {
  try {
    const coordinates = JSON.parse(req.body.coordinates);
    if (!coordinates || coordinates.length < 3) {
      return res.status(400).json({ error: 'At least 3 coordinates required' });
    }

    const { left, top, width, height } = boundingBox(coordinates);

    let image = sharp(req.file.buffer).extract({ left, top, width, height });

    const { rows } = await pool.query(
      'SELECT * FROM configs WHERE logo_image IS NOT NULL ORDER BY id DESC LIMIT 1'
    );

    if (rows.length > 0) {
      const config = rows[0];
      const logoBuffer = config.logo_image;

      const scaleDown = Math.min(config.scale_down || 0.1, 0.25);
      const logoWidth = Math.max(1, Math.round(width * scaleDown));

      const scaledLogo = await sharp(logoBuffer).resize(logoWidth).png().toBuffer();
      const logoMeta = await sharp(scaledLogo).metadata();

      const gravity = positionToGravity(config.logo_position, width, height, logoMeta.width, logoMeta.height);

      const croppedBuffer = await image.png().toBuffer();
      const result = await sharp(croppedBuffer)
        .composite([{ input: scaledLogo, ...gravity }])
        .png()
        .toBuffer();

      res.set('Content-Type', 'image/png');
      return res.send(result);
    }

    const result = await image.png().toBuffer();
    res.set('Content-Type', 'image/png');
    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate image' });
  }
});

function positionToGravity(position, imgWidth, imgHeight, logoWidth, logoHeight) {
  const margin = 10;
  const positions = {
    'top-left':     { top: margin, left: margin },
    'top-right':    { top: margin, left: imgWidth - logoWidth - margin },
    'bottom-left':  { top: imgHeight - logoHeight - margin, left: margin },
    'bottom-right': { top: imgHeight - logoHeight - margin, left: imgWidth - logoWidth - margin },
    'center':       { top: Math.round((imgHeight - logoHeight) / 2), left: Math.round((imgWidth - logoWidth) / 2) },
  };
  return positions[position] || positions['bottom-right'];
}

module.exports = router;
