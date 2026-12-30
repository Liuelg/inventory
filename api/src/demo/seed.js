import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../models/User.js";
import Category from "../models/Category.js";
import SubCategory from "../models/SubCategory.js";
import Products from "../models/Products.js";
import Store from "../models/Stores.js";
import Stock from "../models/Stock.js";
import Stockout from "../models/Stockout.js";
import Sale from "../models/Sale.js";
import InvoiceCounter from "../models/InvoiceCounter.js";
import CurrencyRate from "../models/CurrencyRate.js";
import { DEMO_PASSWORD } from "./config.js";
import { seedErpData } from "./seed-erp.js";
import { currentCompany } from "../tenancy/context.js";
import { companyConnection } from "../tenancy/model.js";

/*
 * Fictional sample data for the public demo. Nothing here comes from the
 * real business: names, stores, prices and sales are all generated.
 */

const RATES = { eur: 0.92, usd: 1, birr: 145, visa: 1, gbp: 0.79 };

const CATALOG = {
  Bags: {
    Handbags: [
      ["Classic Tote Bag", 85],
      ["Crossbody Mini Bag", 60],
      ["Vintage Satchel", 95],
    ],
    Backpacks: [
      ["Urban Backpack", 120],
      ["Laptop Backpack", 135],
    ],
    "Travel Bags": [["Weekender Duffel", 160]],
  },
  Wallets: {
    "Men's Wallets": [
      ["Bifold Wallet", 35],
      ["Trifold Wallet", 40],
    ],
    "Card Holders": [
      ["Slim Card Holder", 18],
      ["Passport Cover", 25],
    ],
  },
  Jackets: {
    "Men's Jackets": [
      ["Biker Jacket", 240],
      ["Bomber Jacket", 220],
    ],
    "Women's Jackets": [
      ["Moto Jacket", 230],
      ["Suede Trench Coat", 280],
    ],
  },
  Accessories: {
    Belts: [
      ["Reversible Belt", 30],
      ["Braided Belt", 28],
    ],
    Keychains: [["Leather Keychain", 8]],
  },
  Shoes: {
    Boots: [["Chelsea Boots", 150]],
    Loafers: [["Penny Loafers", 110]],
  },
};

const STORES = [
  { name: "Downtown Store", code: "DTN", address: "12 Main Street", defaultCurrency: "usd", salesName: "Dana Downtown", email: "sales.downtown@demo.com" },
  { name: "City Mall Store", code: "MAL", address: "City Mall, Level 2", defaultCurrency: "birr", salesName: "Milo Mall", email: "sales.mall@demo.com" },
  { name: "Airport Store", code: "APT", address: "Terminal 1, Departures", defaultCurrency: "usd", salesName: "Ari Airport", email: "sales.airport@demo.com" },
];

const CUSTOMERS = ["", "", "", "Walk-in", "Alex", "Sam", "Jordan", "Taylor", "Morgan", "Riley", "Casey"];

// Small deterministic PRNG so every reset produces the same-looking demo.
function makeRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function clearDatabase() {
  // Only the current company's database. mongoose.connection is always the first company's.
  const { db } = companyConnection(currentCompany());
  const collections = await db.listCollections().toArray();
  for (const { name } of collections) {
    // The company itself stays, only its data is reset
    if (name.startsWith("system.") || name === "companies") continue;
    // deleteMany keeps the indexes in place
    await db.collection(name).deleteMany({});
  }
}

// Validate through Mongoose, then insert raw so the generated createdAt
// dates are kept instead of being overwritten with "now".
async function insertDocs(Model, docs) {
  const prepared = [];
  for (const doc of docs) {
    const model = new Model(doc);
    await model.validate();
    prepared.push(model.toObject({ depopulate: true }));
  }
  if (prepared.length) await Model.collection.insertMany(prepared);
}

/**
 * Wipes the current company and fills it with sample data. With `newCompany` nothing
 * is erased: the company must be empty apart from the admin it was created with.
 */
export async function seedDemoData({ newCompany = false, password: plainPassword = DEMO_PASSWORD } = {}) {
  const random = makeRandom(20260101);
  const randInt = (min, max) => min + Math.floor(random() * (max - min + 1));
  const pick = (arr) => arr[Math.floor(random() * arr.length)];
  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const now = new Date();
  const dayAt = (daysAgo, hour, minute = randInt(0, 59)) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, randInt(0, 59), 0);
    return d;
  };
  const oid = () => new mongoose.Types.ObjectId();
  const stamp = (date) => ({ createdAt: date, updatedAt: date });

  // Build indexes first. Some schemas declare the same index twice (e.g. Sale.invoiceNumber),
  // which MongoDB reports as a conflict; that is harmless, so only warn.
  await Promise.all(
    [User, Category, SubCategory, Products, Store, Stock, Stockout, Sale, InvoiceCounter, CurrencyRate].map((m) =>
      m.init().catch((err) => console.warn(`[demo] Index warning on ${m.modelName}: ${err.codeName || err.message}`))
    )
  );
  if (!newCompany) {
    await clearDatabase();
  } else if ((await User.countDocuments()) > 1 || (await Store.exists({})) || (await Sale.exists({}))) {
    throw new Error("This company already has data");
  }

  /* ----------------------------- Users & stores ---------------------------- */
  const password = await bcrypt.hash(plainPassword, 10);
  const accountDate = dayAt(90, 9);

  const admin = { _id: oid(), name: "Demo Admin", email: "admin@demo.com", role: "admin", is_active: true, password, ...stamp(accountDate) };
  const stockUser = { _id: oid(), name: "Sam Stock", email: "stock@demo.com", role: "stock", is_active: true, password, ...stamp(accountDate) };

  const erpUsers = [
    { name: "Hana HR", email: "hr@demo.com", role: "hr" },
    { name: "Fikru Finance", email: "finance@demo.com", role: "finance" },
  ].map((user) => ({ _id: oid(), ...user, is_active: true, password, ...stamp(accountDate) }));

  const stores = STORES.map((s) => ({ ...s, _id: oid(), salesUserId: oid(), items: [] }));
  const salesUsers = stores.map((s) => ({
    _id: s.salesUserId,
    name: s.salesName,
    email: s.email,
    role: "sales",
    is_active: true,
    store: s._id,
    password,
    ...stamp(accountDate),
  }));

  /* -------------------------- Categories & products ------------------------ */
  const categories = [];
  const subCategories = [];
  const products = [];
  let productNo = 1;
  for (const [catName, subs] of Object.entries(CATALOG)) {
    const category = { _id: oid(), name: catName, ...stamp(accountDate) };
    categories.push(category);
    for (const [subName, items] of Object.entries(subs)) {
      const sub = { _id: oid(), name: subName, category: category._id, ...stamp(accountDate) };
      subCategories.push(sub);
      for (const [name, price] of items) {
        products.push({
          _id: oid(),
          name,
          description: `Genuine leather ${name.toLowerCase()} (sample product).`,
          category: category._id,
          subCategory: sub._id,
          price: { amount: price, currency: "USD" },
          prices: [],
          tags: [catName.toLowerCase(), subName.toLowerCase()],
          code: `DM-${String(productNo++).padStart(3, "0")}`,
        });
      }
    }
  }

  /* ------------------------- Central stock receipts ------------------------ */
  const stockReceipts = [
    { daysAgo: 60, note: "Opening stock", subset: products },
    { daysAgo: 40, note: "Supplier delivery #2", subset: shuffle(products).slice(0, 14) },
    { daysAgo: 21, note: "Supplier delivery #3", subset: shuffle(products).slice(0, 10) },
  ].map(({ daysAgo, note, subset }) => {
    const date = dayAt(daysAgo, 9);
    const items = subset.map((p) => {
      const quantity = p.price.amount >= 150 ? randInt(30, 50) : randInt(70, 120);
      return { item_id: p._id, quantity, remaining: quantity, price: p.price.amount, group: null };
    });
    return {
      _id: oid(),
      created_by: stockUser._id,
      date,
      items,
      totalAmount: items.reduce((sum, i) => sum + i.quantity * i.price, 0),
      description: note,
      note: "Sample data",
      ...stamp(date),
    };
  });

  const centralAvailable = (productId, date) =>
    stockReceipts
      .filter((r) => r.date <= date)
      .flatMap((r) => r.items)
      .filter((i) => i.item_id.equals(productId))
      .reduce((sum, i) => sum + i.remaining, 0);

  // FIFO deduction, mirroring PATCH /api/stockouts/:id/accept
  const deductCentral = (productId, qty) => {
    for (const receipt of [...stockReceipts].sort((a, b) => a.date - b.date)) {
      for (const item of receipt.items) {
        if (qty <= 0) return;
        if (!item.item_id.equals(productId) || item.remaining <= 0) continue;
        const take = Math.min(qty, item.remaining);
        item.remaining -= take;
        qty -= take;
      }
    }
  };

  const addToStore = (store, productId, quantity, price) => {
    const existing = store.items.find((i) => i.item_id.equals(productId) && i.price === price);
    if (existing) existing.quantity += quantity;
    else store.items.push({ _id: oid(), item_id: productId, quantity, price, group: null });
  };

  /* ---------------------- Stockouts (transfers to stores) ------------------- */
  const stockouts = [];
  const buildStockoutItems = (date, count, minQty, maxQty) =>
    shuffle(products)
      .slice(0, count)
      .map((p) => {
        const available = centralAvailable(p._id, date);
        const quantity = Math.min(available, randInt(minQty, maxQty));
        return { item_id: p._id, quantity, price: p.price.amount, group: null };
      })
      .filter((i) => i.quantity > 0);

  const acceptStockout = (store, daysAgo) => {
    const date = dayAt(daysAgo, 10);
    const items = buildStockoutItems(date, randInt(11, 15), 10, 20);
    for (const item of items) {
      deductCentral(item.item_id, item.quantity);
      addToStore(store, item.item_id, item.quantity, item.price);
    }
    const acceptedAt = new Date(date.getTime() + randInt(2, 20) * 3600 * 1000);
    stockouts.push({
      _id: oid(),
      created_by: stockUser._id,
      date,
      store: store._id,
      items,
      status: "accepted",
      accepted_by: store.salesUserId,
      accepted_at: acceptedAt,
      note: "Regular restock",
      ...stamp(date),
    });
  };

  /* ---------------------------------- Sales -------------------------------- */
  const sales = [];
  const invoiceSeq = new Map(stores.map((s) => [s._id.toString(), 0]));
  const round = (n, currency) => (currency === "birr" ? Math.round(n) : Math.round(n * 100) / 100);

  const makeSale = (store, dateTime) => {
    const inStock = store.items.filter((i) => i.quantity > 0);
    if (!inStock.length) return;
    const lines = shuffle(inStock).slice(0, random() < 0.6 ? 1 : Math.min(2, inStock.length));
    const roll = random();
    const currency = roll < 0.65 ? store.defaultCurrency : roll < 0.9 ? (store.defaultCurrency === "usd" ? "birr" : "usd") : pick(["eur", "visa"]);

    const items = lines.map((line) => {
      const quantity = random() < 0.8 ? 1 : Math.min(2, line.quantity);
      line.quantity -= quantity;
      const item = { _id: oid(), item_id: line.item_id, quantity, eur: 0, usd: 0, birr: 0, visa: 0, gbp: 0, price: line.price };
      item[currency] = round(line.price * quantity * RATES[currency], currency);
      return item;
    });

    const seq = invoiceSeq.get(store._id.toString()) + 1;
    invoiceSeq.set(store._id.toString(), seq);
    sales.push({
      _id: oid(),
      items,
      totalAmount: items.reduce((sum, i) => sum + i[currency] / RATES[currency], 0),
      rates: RATES,
      customerName: pick(CUSTOMERS) || undefined,
      salesName: store.salesName,
      store: store._id,
      processedBy: store.salesUserId,
      date_time: dateTime,
      invoiceNumber: `${store.code}-${String(seq).padStart(3, "0")}`,
      source: "ims",
      ...stamp(dateTime),
    });
  };

  // Walk the timeline day by day so stores only sell what they have received.
  const acceptDays = { 50: true, 30: true, 14: true };
  for (let daysAgo = 50; daysAgo >= 0; daysAgo--) {
    if (acceptDays[daysAgo]) stores.forEach((store) => acceptStockout(store, daysAgo));
    if (daysAgo > 29) continue;

    for (const store of stores) {
      const times = [];
      const count = randInt(1, 4);
      for (let n = 0; n < count; n++) {
        if (daysAgo === 0) {
          // Today's sales land in the last few hours so the dashboard isn't empty.
          const minutesSinceMidnight = now.getHours() * 60 + now.getMinutes();
          const back = randInt(1, Math.max(1, Math.min(minutesSinceMidnight, 8 * 60)));
          times.push(new Date(now.getTime() - back * 60 * 1000));
        } else {
          times.push(dayAt(daysAgo, randInt(9, 19)));
        }
      }
      times.sort((a, b) => a - b).forEach((t) => makeSale(store, t));
    }
  }

  // A few transfers still waiting for the store to accept, plus one rejected.
  stores.forEach((store, index) => {
    const date = dayAt(index + 1, 11);
    stockouts.push({
      _id: oid(),
      created_by: stockUser._id,
      date,
      store: store._id,
      items: buildStockoutItems(date, randInt(3, 5), 3, 8),
      status: "pending",
      note: "Awaiting store confirmation",
      ...stamp(date),
    });
  });
  const rejectedDate = dayAt(20, 15);
  stockouts.push({
    _id: oid(),
    created_by: stockUser._id,
    date: rejectedDate,
    store: stores[2]._id,
    items: buildStockoutItems(rejectedDate, 2, 4, 6),
    status: "rejected",
    note: "Wrong sizes sent",
    ...stamp(rejectedDate),
  });

  /* --------------------------------- Insert -------------------------------- */
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  await insertDocs(User, [...(newCompany ? [] : [admin]), stockUser, ...erpUsers, ...salesUsers]);
  await insertDocs(Category, categories);
  await insertDocs(SubCategory, subCategories);
  await insertDocs(Products, products);
  await insertDocs(
    Store,
    stores.map((s) => ({
      _id: s._id,
      name: s.name,
      code: s.code,
      address: s.address,
      manager_id: s.salesUserId,
      items: s.items,
      pedsEnabled: false,
      defaultCurrency: s.defaultCurrency,
    }))
  );
  await insertDocs(Stock, stockReceipts);
  await insertDocs(Stockout, stockouts);
  await insertDocs(Sale, sales);
  await insertDocs(
    InvoiceCounter,
    stores.map((s) => ({ store: s._id, sequence: invoiceSeq.get(s._id.toString()) }))
  );
  await insertDocs(CurrencyRate, [
    { base: "USD", rates: RATES, date: today, ...stamp(today) },
  ]);

  const erp = await seedErpData(now);

  return {
    users: 2 + erpUsers.length + salesUsers.length,
    products: products.length,
    stores: stores.length,
    stockReceipts: stockReceipts.length,
    stockouts: stockouts.length,
    sales: sales.length,
    ...erp,
  };
}

export async function isDatabaseEmpty() {
  return (await User.estimatedDocumentCount()) === 0;
}
