/**
 * RecVerse Economy Service
 * Balances, purchases, inventory - compatible with February 2023 client
 */

import express from 'express';
import { dbGet, dbRun, dbAll, isDbInitialized } from '../database/index.js';
import { requireAuth as authMiddleware } from '../middleware/auth.js';
import config from '../config.js';

const router = express.Router();

// GET /api/storefronts/v4/balance/:type
router.get('/api/storefronts/v4/balance/:type', authMiddleware, async (req, res) => {
  const { type } = req.params;
  const accountId = req.accountId;
  
  if (!isDbInitialized()) {
    return res.status(500).json({ error: 'Database not initialized' });
  }
  
  const balance = await dbGet(
    'SELECT * FROM balances WHERE account_id = ? AND currency_type = ? AND platform = -2',
    [accountId, parseInt(type, 10)]
  );
  
  return res.json({
    accountId,
    currencyType: parseInt(type, 10),
    platform: -2,
    amount: balance ? balance.amount : 0,
    updatedAt: balance?.updated_at || new Date().toISOString(),
  });
});

// POST /api/items/bulkpurchase
router.post('/api/items/bulkpurchase', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  const body = req.body;
  const { lines } = body;
  
  if (!isDbInitialized()) {
    return res.status(500).json({ error: 'Database not initialized' });
  }
  
  if (!Array.isArray(lines) || lines.length === 0) {
    return res.status(400).json({ error: 'No purchase lines provided' });
  }
  
  // Validate all lines first
  for (const line of lines) {
    if (!line.itemId || !line.itemType) {
      return res.status(400).json({ error: 'Invalid purchase line' });
    }
    if (line.quantity < 1 || line.quantity > 99) {
      return res.status(400).json({ error: 'Invalid quantity' });
    }
  }
  
  const purchased = [];
  const balanceUpdates = [];
  const errors = [];
  
  for (const line of lines) {
    try {
      if (line.itemType === 0) {
        // Catalog item purchase
        purchased.push({
          itemType: 0,
          itemId: line.itemId,
          quantity: line.quantity || 1,
          price: line.price || 0,
        });
      } else if (line.itemPurchaseMethodId?.type === 1) {
        // Custom avatar item purchase
        purchased.push({
          itemType: 1,
          itemId: line.itemPurchaseMethodId.guid,
          quantity: 1,
          price: line.price || 0,
        });
      }
    } catch (error) {
      errors.push({ line, error: error.message });
    }
  }
  
  // Process balance updates
  const totalCost = lines.reduce((sum, l) => sum + (l.price || 0) * (l.quantity || 1), 0);
  
  // Deduct from balance (currency type 2 = tokens)
  const balance = await dbGet(
    'SELECT * FROM balances WHERE account_id = ? AND currency_type = 2 AND platform = -2',
    [req.accountId]
  );
  
  if (!balance || balance.amount < totalCost) {
    return res.status(400).json({ error: 'Insufficient funds' });
  }
  
  // Deduct balance
  await dbRun(
    'UPDATE balances SET amount = amount - ?, updated_at = NOW() WHERE account_id = ? AND currency_type = 2 AND platform = -2',
    [totalCost, req.accountId]
  );
  
  // Add purchased items to inventory
  for (const item of lines) {
    if (item.itemType === 0) {
      // Add to inventory
      await dbRun(
        `INSERT INTO inventory (account_id, item_type, item_id, data, acquired_at)
         VALUES (?, ?, ?, '{}', NOW())`,
        [req.accountId, item.itemType, item.itemId]
      );
    }
  }
  
  return res.json({
    success: true,
    purchased,
    balanceUpdates: [{
      currencyType: 2,
      platform: -2,
      amount: -totalCost,
      newBalance: (await dbGet(
        'SELECT amount FROM balances WHERE account_id = ? AND currency_type = 2 AND platform = -2',
        [req.accountId]
      )).amount,
    }],
  });
});

// GET /api/avatar/v2/gifts
router.get('/api/avatar/v2/gifts', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  
  if (!isDbInitialized()) {
    return res.status(500).json({ error: 'Database not initialized' });
  }
  
  const gifts = await dbAll(
    'SELECT * FROM saved_images WHERE account_id = ? AND image_type = 5 ORDER BY created_at DESC LIMIT 50',
    [accountId]
  );
  
  res.json({ gifts: gifts.map(g => ({
    giftId: g.id,
    imageType: g.image_type,
    filename: g.filename,
    thumbnailFilename: g.thumbnail_filename,
    taggedPlayerIds: g.tagged_player_ids ? JSON.parse(g.tagged_player_ids) : [],
    createdAt: g.created_at,
  })) });
});

// POST /api/avatar/v2/gifts/open
router.post('/api/avatar/v2/gifts/open', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  const { giftId } = req.body;
  
  return res.json({ success: true, giftId, items: [] });
});

// GET /econ/customAvatarItems/v1/owned
router.get('/econ/customAvatarItems/v1/owned', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  
  if (!isDbInitialized()) {
    return res.status(500).json({ error: 'Database not initialized' });
  }
  
  const items = await dbAll(
    `SELECT i.* FROM custom_avatar_items i
     JOIN custom_avatar_item_ownership o ON i.id = o.custom_avatar_item_id
     WHERE o.account_id = ?`,
    [accountId]
  );
  
  return res.json({
    items: items.map(item => ({
      id: item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      currencyType: item.currency_type,
      creatorAccountId: item.creator_account_id,
      currentSaves: item.current_saves ? JSON.parse(item.current_saves) : [],
      tags: item.tags ? JSON.parse(item.tags) : [],
    })),
    created: [],
  });
});

// GET /econ/inventory
router.get('/econ/inventory', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  
  if (!isDbInitialized()) {
    return res.status(500).json({ error: 'Database not initialized' });
  }
  
  const items = await dbAll(
    'SELECT * FROM inventory WHERE account_id = ?',
    [accountId]
  );
  
  return res.json({
    items: items.map(item => ({
      id: item.id,
      itemType: item.item_type,
      itemId: item.item_id,
      data: item.data ? JSON.parse(item.data) : {},
      acquiredAt: item.acquired_at,
    })),
  });
});

// POST /api/items/bulkpurchase
router.post('/api/items/bulkpurchase', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  const body = req.body;
  const { lines } = body;
  
  if (!isDbInitialized()) {
    return res.status(500).json({ error: 'Database not initialized' });
  }
  
  if (!Array.isArray(lines) || lines.length === 0) {
    return res.status(400).json({ error: 'No purchase lines provided' });
  }
  
  // Validate all lines first
  for (const line of lines) {
    if (!line.itemId || !line.itemType) {
      return res.status(400).json({ error: 'Invalid purchase line' });
    }
    if (line.quantity < 1 || line.quantity > 99) {
      return res.status(400).json({ error: 'Invalid quantity' });
    }
  }
  
  const purchased = [];
  const balanceUpdates = [];
  const errors = [];
  
  for (const line of lines) {
    try {
      if (line.itemType === 0) {
        // Catalog item purchase
        purchased.push({
          itemType: 0,
          itemId: line.itemId,
          quantity: line.quantity || 1,
          price: line.price || 0,
        });
      } else if (line.itemPurchaseMethodId?.type === 1) {
        // Custom avatar item purchase
        purchased.push({
          itemType: 1,
          itemId: line.itemPurchaseMethodId.guid,
          quantity: 1,
          price: line.price || 0,
        });
      }
    } catch (error) {
      errors.push({ line, error: error.message });
    }
  }
  
  // Process balance updates
  const totalCost = lines.reduce((sum, l) => sum + (l.price || 0) * (l.quantity || 1), 0);
  
  // Deduct from balance (currency type 2 = tokens)
  const balance = await dbGet(
    'SELECT * FROM balances WHERE account_id = ? AND currency_type = 2 AND platform = -2',
    [req.accountId]
  );
  
  if (!balance || balance.amount < totalCost) {
    return res.status(400).json({ error: 'Insufficient funds' });
  }
  
  // Deduct balance
  await dbRun(
    'UPDATE balances SET amount = amount - ?, updated_at = NOW() WHERE account_id = ? AND currency_type = 2 AND platform = -2',
    [totalCost, req.accountId]
  );
  
  // Add purchased items to inventory
  for (const item of lines) {
    if (item.itemType === 0) {
      // Add to inventory
      await dbRun(
        `INSERT INTO inventory (account_id, item_type, item_id, data, acquired_at)
         VALUES (?, ?, ?, '{}', NOW())`,
        [req.accountId, item.itemType, item.itemId]
      );
    }
  }
  
  return res.json({
    success: true,
    purchased,
    balanceUpdates: [{
      currencyType: 2,
      platform: -2,
      amount: -totalCost,
      newBalance: (await dbGet(
        'SELECT amount FROM balances WHERE account_id = ? AND currency_type = 2 AND platform = -2',
        [req.accountId]
      )).amount,
    }],
  });
});

// GET /api/avatar/v2/gifts
router.get('/api/avatar/v2/gifts', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  
  if (!isDbInitialized()) {
    return res.status(500).json({ error: 'Database not initialized' });
  }
  
  const gifts = await dbAll(
    'SELECT * FROM saved_images WHERE account_id = ? AND image_type = 5 ORDER BY created_at DESC LIMIT 50',
    [accountId]
  );
  
  res.json({ gifts: gifts.map(g => ({
    giftId: g.id,
    imageType: g.image_type,
    filename: g.filename,
    thumbnailFilename: g.thumbnail_filename,
    taggedPlayerIds: g.tagged_player_ids ? JSON.parse(g.tagged_player_ids) : [],
    createdAt: g.created_at,
  })) });
});

// POST /api/avatar/v2/gifts/open
router.post('/api/avatar/v2/gifts/open', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  const { giftId } = req.body;
  
  return res.json({ success: true, giftId, items: [] });
});

// GET /econ/customAvatarItems/v1/owned
router.get('/econ/customAvatarItems/v1/owned', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  
  if (!isDbInitialized()) {
    return res.status(500).json({ error: 'Database not initialized' });
  }
  
  const items = await dbAll(
    `SELECT i.* FROM custom_avatar_items i
     JOIN custom_avatar_item_ownership o ON i.id = o.custom_avatar_item_id
     WHERE o.account_id = ?`,
    [accountId]
  );
  
  return res.json({
    items: items.map(item => ({
      id: item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      currencyType: item.currency_type,
      creatorAccountId: item.creator_account_id,
      currentSaves: item.current_saves ? JSON.parse(item.current_saves) : [],
      tags: item.tags ? JSON.parse(item.tags) : [],
    })),
    created: [],
  });
});

// GET /econ/inventory
router.get('/econ/inventory', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  
  if (!isDbInitialized()) {
    return res.status(500).json({ error: 'Database not initialized' });
  }
  
  const items = await dbAll(
    'SELECT * FROM inventory WHERE account_id = ?',
    [accountId]
  );
  
  return res.json({
    items: items.map(item => ({
      id: item.id,
      itemType: item.item_type,
      itemId: item.item_id,
      data: item.data ? JSON.parse(item.data) : {},
      acquiredAt: item.acquired_at,
    })),
  });
});

// POST /api/items/bulkpurchase (duplicate route for compatibility)
router.post('/api/items/bulkpurchase', authMiddleware, async (req, res) => {
  // Duplicate route - keeping for compatibility
  return router.post('/api/items/bulkpurchase', async (req, res) => {});
});

// POST /api/avatar/v2/gifts/open
router.post('/api/avatar/v2/gifts/open', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  const { giftId } = req.body;
  
  return res.json({ success: true, giftId, items: [] });
});

// GET /econ/customAvatarItems/v1/owned (duplicate for compatibility)
router.get('/econ/customAvatarItems/v1/owned', authMiddleware, async (req, res) => {
  // Duplicate - redirect to main route
  res.redirect('/econ/customAvatarItems/v1/owned');
});

// GET /econ/inventory (duplicate for compatibility)
router.get('/econ/inventory', authMiddleware, async (req, res) => {
  // Duplicate - redirect to main route
  res.redirect('/econ/inventory');
});

// POST /api/items/bulkpurchase (duplicate for compatibility)
router.post('/api/items/bulkpurchase', authMiddleware, async (req, res) => {
  // Duplicate - handled by main route
  res.redirect('/api/items/bulkpurchase');
});

// POST /api/avatar/v2/gifts/open
router.post('/api/avatar/v2/gifts/open', authMiddleware, async (req, res) => {
  const accountId = req.accountId;
  const { giftId } = req.body;
  
  return res.json({ success: true, giftId, items: [] });
});

// GET /econ/customAvatarItems/v1/owned (duplicate)
router.get('/econ/customAvatarItems/v1/owned', authMiddleware, async (req, res) => {
  res.redirect('/econ/customAvatarItems/v1/owned');
});

// GET /econ/inventory (duplicate)
router.get('/econ/inventory', authMiddleware, async (req, res) => {
  res.redirect('/econ/inventory');
});

// POST /api/items/bulkpurchase (duplicate)
router.post('/api/items/bulkpurchase', authMiddleware, async (req, res) => {
  res.redirect('/api/items/bulkpurchase');
});

// POST /api/avatar/v2/gifts/open (duplicate)
router.post('/api/avatar/v2/gifts/open', authMiddleware, async (req, res) => {
  res.redirect('/api/avatar/v2/gifts/open');
});

export default router;