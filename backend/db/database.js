/**
 * AgriChain — NeDB Database Layer
 * Pure JavaScript embedded database — no native compilation needed!
 * API style similar to MongoDB but local file-based storage.
 */

const Datastore = require('@seald-io/nedb');
const path = require('path');

const DB_DIR = path.join(__dirname);

// Initialize all collections
const db = {
  users: new Datastore({ filename: path.join(DB_DIR, 'users.db'), autoload: true }),
  farms: new Datastore({ filename: path.join(DB_DIR, 'farms.db'), autoload: true }),
  harvests: new Datastore({ filename: path.join(DB_DIR, 'harvests.db'), autoload: true }),
  prices: new Datastore({ filename: path.join(DB_DIR, 'prices.db'), autoload: true }),
  demands: new Datastore({ filename: path.join(DB_DIR, 'demands.db'), autoload: true }),
  matches: new Datastore({ filename: path.join(DB_DIR, 'matches.db'), autoload: true }),
  traceability: new Datastore({ filename: path.join(DB_DIR, 'traceability.db'), autoload: true }),
  weather: new Datastore({ filename: path.join(DB_DIR, 'weather.db'), autoload: true }),
  quality: new Datastore({ filename: path.join(DB_DIR, 'quality.db'), autoload: true }),
  disease: new Datastore({ filename: path.join(DB_DIR, 'disease.db'), autoload: true }),
  notifications: new Datastore({ filename: path.join(DB_DIR, 'notifications.db'), autoload: true }),
  credits: new Datastore({ filename: path.join(DB_DIR, 'credits.db'), autoload: true }),
  routes: new Datastore({ filename: path.join(DB_DIR, 'routes.db'), autoload: true }),
};

// Create indexes for performance
db.users.ensureIndex({ fieldName: 'username', unique: true });
db.users.ensureIndex({ fieldName: 'email', unique: true });
db.farms.ensureIndex({ fieldName: 'farmer_id' });
db.harvests.ensureIndex({ fieldName: 'farmer_id' });
db.harvests.ensureIndex({ fieldName: 'farm_id' });
db.demands.ensureIndex({ fieldName: 'buyer_id' });
db.matches.ensureIndex({ fieldName: 'demand_id' });
db.traceability.ensureIndex({ fieldName: 'batch_id' });
db.notifications.ensureIndex({ fieldName: 'user_id' });
db.weather.ensureIndex({ fieldName: 'location_key', unique: true });

// Promisified helper wrappers
const asyncDB = {};
Object.keys(db).forEach(col => {
  asyncDB[col] = {
    insert: (doc) => new Promise((res, rej) => db[col].insert(doc, (e, d) => e ? rej(e) : res(d))),
    find: (query, sort) => new Promise((res, rej) => {
      let cursor = db[col].find(query);
      if (sort) cursor = cursor.sort(sort);
      cursor.exec((e, d) => e ? rej(e) : res(d));
    }),
    findOne: (query) => new Promise((res, rej) => db[col].findOne(query, (e, d) => e ? rej(e) : res(d))),
    update: (query, update, options = {}) => new Promise((res, rej) => db[col].update(query, update, options, (e, n) => e ? rej(e) : res(n))),
    remove: (query, options = {}) => new Promise((res, rej) => db[col].remove(query, options, (e, n) => e ? rej(e) : res(n))),
    count: (query) => new Promise((res, rej) => db[col].count(query, (e, n) => e ? rej(e) : res(n))),
  };
});

module.exports = { db: asyncDB, rawDB: db };
