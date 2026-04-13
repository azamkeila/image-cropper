const express = require('express');
const multer = require('multer');
const { pool } = require('../db');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });


router.post('/', upload.single('logoImage'), async (req, res) => {
  try {
    let scaleDown = parseFloat(req.body.scaleDown) || 0.1;
    if (scaleDown > 0.25) scaleDown = 0.25;

    const logoPosition = req.body.logoPosition || 'bottom-right';
    const logoImage = req.file ? req.file.buffer : null;

    const { rows } = await pool.query(
      'INSERT INTO configs (scale_down, logo_position, logo_image) VALUES ($1, $2, $3) RETURNING id, scale_down, logo_position',
      [scaleDown, logoPosition, logoImage]
    );

    res.status(201).json({
      id: rows[0].id,
      scaleDown: rows[0].scale_down,
      logoPosition: rows[0].logo_position,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save config' });
  }
});


router.put('/:id', upload.single('logoImage'), async (req, res) => {
  try {
    const { id } = req.params;
    let scaleDown = parseFloat(req.body.scaleDown) || 0.1;
    if (scaleDown > 0.25) scaleDown = 0.25;

    const logoPosition = req.body.logoPosition || 'bottom-right';
    const logoImage = req.file ? req.file.buffer : null;

    let query, params;
    if (logoImage) {
      query = 'UPDATE configs SET scale_down=$1, logo_position=$2, logo_image=$3 WHERE id=$4 RETURNING id, scale_down, logo_position';
      params = [scaleDown, logoPosition, logoImage, id];
    } else {
      query = 'UPDATE configs SET scale_down=$1, logo_position=$2 WHERE id=$3 RETURNING id, scale_down, logo_position';
      params = [scaleDown, logoPosition, id];
    }

    const { rows } = await pool.query(query, params);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Config not found' });
    }

    res.json({
      id: rows[0].id,
      scaleDown: rows[0].scale_down,
      logoPosition: rows[0].logo_position,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update config' });
  }
});

module.exports = router;
