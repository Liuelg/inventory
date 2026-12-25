import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import Sale from '../models/Sale.js';
import Store from '../models/Stores.js';
import InvoiceCounter from '../models/InvoiceCounter.js';
import { getLatestRates } from '../services/rates.js';
import { uploadSaleImages } from '../middleware/upload.js';
import { sendSaleNotification } from '../services/telegram.js';
import { voidInvoice } from '../services/peds.js';
import EInvoice from '../models/EInvoice.js';
import {
  attachInvoices,
  enqueueSale,
  isStoreEnabled,
  rebuildInvoice,
  saleLock,
  submitInvoice,
} from '../services/einvoice/index.js';

const router = Router();

function deleteImage(imagePath) {
  if (!imagePath) return;
  const fullPath = path.isAbsolute(imagePath) ? imagePath : path.join(process.cwd(), imagePath);
  fs.promises.unlink(fullPath).catch((err) => {
    if (err.code !== 'ENOENT') console.error('Failed to delete image:', err);
  });
}

function computeConvertedTotal(items, rates) {
  const safeRates = {
    eur: rates?.eur > 0 ? rates.eur : 1,
    usd: rates?.usd > 0 ? rates.usd : 1,
    birr: rates?.birr > 0 ? rates.birr : 1,
    visa: rates?.visa > 0 ? rates.visa : 1,
    gbp: rates?.gbp > 0 ? rates.gbp : 1,
  };
  return items.reduce((sum, i) => {
    const eurVal = (i.eur || 0) / safeRates.eur;
    const usdVal = (i.usd || 0) / safeRates.usd;
    const birrVal = (i.birr || 0) / safeRates.birr;
    const visaVal = (i.visa || 0) / safeRates.visa;
    const gbpVal = (i.gbp || 0) / safeRates.gbp;
    return sum + (eurVal + usdVal + birrVal + visaVal + gbpVal);
  }, 0);
}

function parseBody(req) {
  if (req.body.data) {
    try {
      return JSON.parse(req.body.data);
    } catch {
      return { ...req.body };
    }
  }
  return { ...req.body };
}

function mapImagesToItems(body, files) {
  if (!body.items || !Array.isArray(body.items)) return body;
  const items = body.items.map((item, index) => {
    const fieldName = `image_${index}`;
    const uploaded = files?.[fieldName];
    if (uploaded && uploaded[0]) {
      return { ...item, image: `/uploads/sales/${uploaded[0].filename}` };
    }
    // If item already has an image path, keep it unless explicitly cleared
    return item;
  });
  return { ...body, items };
}

function findShelf(store, item) {
  const productId = item.item_id.toString();
  return store.items.find(
    (i) => i.item_id.toString() === productId && (item.price === undefined || i.price === item.price)
  );
}

// Helper to deduct sold items from store inventory. Each deduction is atomic:
// several phones can sell from the same shelf at once.
async function deductItemsFromStore(storeId, items) {
  const store = await Store.findById(storeId);
  if (!store) {
    throw new Error('Store not found');
  }

  const done = [];
  try {
    for (const sold of items) {
      const existing = findShelf(store, sold);
      if (!existing) {
        throw new Error('Product not available in store');
      }

      const result = await Store.updateOne(
        { _id: storeId, items: { $elemMatch: { _id: existing._id, quantity: { $gte: sold.quantity } } } },
        { $inc: { 'items.$.quantity': -sold.quantity } }
      );
      if (result.matchedCount === 0) {
        throw new Error(
          `Insufficient stock. Available: ${existing.quantity}, Requested: ${sold.quantity}`
        );
      }
      done.push(sold);
    }
  } catch (err) {
    // All or nothing
    await restoreItemsToStore(storeId, done);
    throw err;
  }
}

// Helper to restore items to store inventory
async function restoreItemsToStore(storeId, items) {
  if (items.length === 0) return;
  const store = await Store.findById(storeId);
  if (!store) {
    throw new Error('Store not found');
  }

  for (const item of items) {
    const existing = findShelf(store, item);
    const result = existing && await Store.updateOne(
      { _id: storeId, 'items._id': existing._id },
      { $inc: { 'items.$.quantity': item.quantity } }
    );
    if (result?.matchedCount) continue;

    await Store.updateOne({ _id: storeId }, {
      $push: {
        items: {
          item_id: item.item_id,
          quantity: item.quantity,
          price: item.price ?? ((item.eur || 0) + (item.usd || 0) + (item.birr || 0) + (item.visa || 0) + (item.gbp || 0)),
        },
      },
    });
  }
}

router.post('/', uploadSaleImages, async (req, res) => {
  try {
    const isAdmin = req.user?.role === 'admin';
    const body = mapImagesToItems(parseBody(req), req.files);

    // Parse date_time preserving the actual time; fallback to now if missing/invalid
    if (body.date_time) {
      const d = new Date(body.date_time);
      body.date_time = isNaN(d.getTime()) ? new Date() : d;
    }

    // Use the logged-in user's assigned store, or allow admin to specify one
    const storeId = isAdmin && body.store ? body.store : req.user?.store;
    if (!storeId) {
      return res.status(400).json({ message: 'Your account is not assigned to a store. Contact an admin.' });
    }

    // Get store code for invoice generation
    const store = await Store.findById(storeId);
    if (!store) {
      return res.status(400).json({ message: 'Assigned store not found.' });
    }
    if (!store.code) {
      return res.status(400).json({ message: 'Assigned store does not have a branch code. Contact an admin.' });
    }

    // The app resends a sale when the connection dropped before our answer
    const clientRef = typeof body.clientRef === 'string' && body.clientRef ? body.clientRef : undefined;
    if (clientRef) {
      const existing = await Sale.findOne({ clientRef, store: storeId });
      if (existing) {
        Object.values(req.files || {}).flat().forEach((file) => deleteImage(file.path));
        return res.status(200).json((await attachInvoices([existing]))[0]);
      }
    }

    // Atomically increment invoice counter for this store
    const counter = await InvoiceCounter.findOneAndUpdate(
      { store: storeId },
      { $inc: { sequence: 1 } },
      { new: true, upsert: true }
    );
    const invoiceNumber = `${store.code}-${String(counter.sequence).padStart(3, '0')}`;

    // Use prices provided in the request body
    const items = body.items.map((i) => ({
      item_id: i.item_id,
      quantity: i.quantity,
      eur: i.eur ?? 0,
      usd: i.usd ?? 0,
      birr: i.birr ?? 0,
      visa: i.visa ?? 0,
      gbp: i.gbp ?? 0,
      price: i.price ?? undefined,
      image: i.image,
    }));

    // Deduct from store inventory
    await deductItemsFromStore(storeId, items);

    let sale;
    try {
      const rates = await getLatestRates();
      const totalAmount = computeConvertedTotal(items, rates);
      const needsEInvoice = (await isStoreEnabled(store)) || undefined;

      sale = new Sale({
        ...body,
        store: storeId,
        invoiceNumber,
        items,
        totalAmount,
        rates,
        processedBy: req.user?.sub,
        salesName: req.user?.name || undefined,
        clientRef,
        needsEInvoice,
      });
      await sale.save();
    } catch (err) {
      // Nothing was sold, so put the stock back
      await restoreItemsToStore(storeId, items);
      throw err;
    }

    // Register the tax invoice in the background. The sale is saved either
    // way: whatever fails here is picked up again by the e-invoice worker.
    if (sale.needsEInvoice) {
      try {
        const invoice = await enqueueSale(sale);
        submitInvoice(invoice._id).catch((err) => {
          console.error('[einvoice] Submit error:', err.message);
        });
      } catch (err) {
        console.error('[einvoice] Could not queue invoice:', err.message);
      }
    }

    // Send Telegram notification (fire-and-forget, should not block the response)
    try {
      const populatedSale = await Sale.findById(sale._id)
        .populate({ path: 'items.item_id', model: 'Products' })
        .lean();
      await sendSaleNotification(populatedSale, store);
    } catch (err) {
      console.error('[telegram] Notification error:', err.message);
    }

    res.status(201).json((await attachInvoices([sale]))[0]);
  } catch (err) {
    // Clean up uploaded images on error
    if (req.files) {
      Object.values(req.files).flat().forEach((file) => deleteImage(file.path));
    }
    res.status(400).json({ message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const isAdmin = req.user?.role === 'admin';
    const query = isAdmin ? {} : { store: req.user?.store };

    const sales = await Sale.find(query)
      .populate('store')
      .populate({
        path: 'items.item_id',
        model: 'Products'
      })
      .sort({ date_time: -1, _id: -1 });
    res.json(await attachInvoices(sales));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/:id', async (req, res) => {
  try {
    const isAdmin = req.user?.role === 'admin';
    const query = isAdmin
      ? { _id: req.params.id }
      : { _id: req.params.id, store: req.user?.store };

    const sale = await Sale.findOne(query)
      .populate('store')
      .populate({
        path: 'items.item_id',
        model: 'Products'
      });

    if (!sale) {
      return res.status(404).json({ message: 'Sale record not found' });
    }

    res.json((await attachInvoices([sale]))[0]);
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid Sale ID format' });
    }
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', uploadSaleImages, async (req, res) => {
  try {
    const isAdmin = req.user?.role === 'admin';
    const body = mapImagesToItems(parseBody(req), req.files);

    // Prevent changing protected fields from the request body
    delete body.store;
    delete body.processedBy;
    delete body.salesName;
    delete body.clientRef;
    delete body.invoiceNumber;
    delete body.needsEInvoice;

    // Always load the existing sale so we can preserve immutable fields
    const existingSale = await Sale.findById(req.params.id);
    if (!existingSale) {
      return res.status(404).json({ message: 'Sale record not found' });
    }

    // Non-admins can only edit their own store's sales
    if (!isAdmin && existingSale.store.toString() !== req.user?.store?.toString?.()) {
      return res.status(404).json({ message: 'Sale record not found' });
    }

    const lock = await saleLock(existingSale, 'edit');
    if (lock) return res.status(409).json({ message: lock });

    // Preserve the original sale date unless the client explicitly sent a new one
    if (!body.date_time) {
      body.date_time = existingSale.date_time;
    }

    // If items are being updated, look up product prices and adjust inventory
    if (body.items !== undefined) {
      // Restore old quantities first
      await restoreItemsToStore(existingSale.store, existingSale.items);

      const items = body.items.map((i) => ({
        item_id: i.item_id,
        quantity: i.quantity,
        eur: i.eur ?? 0,
        usd: i.usd ?? 0,
        birr: i.birr ?? 0,
        visa: i.visa ?? 0,
        gbp: i.gbp ?? 0,
        price: i.price ?? undefined,
        image: i.image,
      }));

      // Deduct new quantities
      const storeId = isAdmin ? existingSale.store : req.user?.store;
      try {
        await deductItemsFromStore(storeId, items);
      } catch (err) {
        // Restore old quantities back since deduction failed
        await restoreItemsToStore(existingSale.store, existingSale.items);
        throw err;
      }

      body.items = items;
      const rates = await getLatestRates();
      body.totalAmount = computeConvertedTotal(items, rates);
      body.rates = rates;
    }

    const updatedSale = await Sale.findByIdAndUpdate(
      req.params.id,
      { $set: body },
      {
        new: true,
        runValidators: true
      }
    ).populate('store').populate({ path: 'items.item_id', model: 'Products' });

    if (!updatedSale) {
      // Clean up uploaded images if update failed
      if (req.files) {
        Object.values(req.files).flat().forEach((file) => deleteImage(file.path));
      }
      return res.status(404).json({ message: 'Sale record not found' });
    }

    // Delete old images that were replaced or cleared
    if (body.items) {
      existingSale.items.forEach((oldItem, index) => {
        const newItem = body.items[index];
        if (oldItem.image && oldItem.image !== newItem?.image) {
          deleteImage(oldItem.image);
        }
      });
    }

    // Only a rejected invoice gets this far: send it again with the new data
    const invoice = await EInvoice.findOne({ sale: updatedSale._id });
    if (invoice) {
      const rebuilt = await rebuildInvoice(invoice, req.user);
      if (rebuilt?.status === 'pending') {
        submitInvoice(rebuilt._id).catch((err) => {
          console.error('[einvoice] Submit error:', err.message);
        });
      }
    }

    res.json((await attachInvoices([updatedSale]))[0]);
  } catch (err) {
    if (req.files) {
      Object.values(req.files).flat().forEach((file) => deleteImage(file.path));
    }
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid Sale ID format' });
    }
    res.status(400).json({ message: err.message });
  }
});


router.delete('/:id', async (req, res) => {
  try {
    const isAdmin = req.user?.role === 'admin';
    const query = isAdmin
      ? { _id: req.params.id }
      : { _id: req.params.id, store: req.user?.store };

    const saleToDelete = await Sale.findOne(query);
    const lock = saleToDelete && (await saleLock(saleToDelete, 'delete'));
    if (lock) return res.status(409).json({ message: lock });

    const deletedSale = await Sale.findOneAndDelete(query);

    if (!deletedSale) {
      return res.status(404).json({ message: 'Sale record not found' });
    }

    // A refused invoice was never registered, so there is nothing to cancel
    await EInvoice.updateOne(
      { sale: deletedSale._id, status: 'rejected' },
      {
        $set: { status: 'cancelled' },
        $push: {
          events: {
            type: 'cancelled',
            message: 'Sale deleted before registration',
            user: req.user?.sub,
            userName: req.user?.name,
          },
        },
      }
    );

    // Restore quantities to store inventory
    await restoreItemsToStore(deletedSale.store, deletedSale.items);

    // Clean up sale item images
    if (deletedSale.items) {
      deletedSale.items.forEach((item) => {
        if (item.image) deleteImage(item.image);
      });
    }

    // If the sale is linked to PEDS, attempt to void it there (fire-and-forget)
    if (deletedSale.pedsInvoiceNo) {
      Store.findById(deletedSale.store)
        .then((store) => {
          if (store && store.pedsEnabled) {
            return voidInvoice(store, deletedSale.pedsInvoiceNo);
          }
          return null;
        })
        .then((result) => {
          if (result) {
            console.log(`[peds] Voided invoice ${deletedSale.pedsInvoiceNo}:`, result.Message);
          }
        })
        .catch((err) => {
          console.error(`[peds] Failed to void invoice ${deletedSale.pedsInvoiceNo}:`, err.message);
        });
    }

    res.json({ message: 'Sale record deleted successfully', deletedSale });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid Sale ID format' });
    }
    res.status(500).json({ message: err.message });
  }
});


export default router;
