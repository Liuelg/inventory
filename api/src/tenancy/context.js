import { AsyncLocalStorage } from "node:async_hooks";

/*
 * Which company the current request (or background job) works for.
 *
 * Every company has its own MongoDB database. Routes never choose one: the
 * auth middleware sets the company here and the models read it (see model.js).
 */
const storage = new AsyncLocalStorage();

/** Lives in the database MONGO_URI points at, as before there were companies. */
export const MAIN_COMPANY = Object.freeze({ isMain: true });

export function runInCompany(company, fn) {
  return storage.run(company, fn);
}

export function currentCompany() {
  return storage.getStore();
}

/**
 * Express middleware that parses a stream (multer) can call next() outside our
 * context. Wrap it so the company is still set for the handlers after it.
 */
export function keepCompany(middleware) {
  return (req, res, next) => {
    const company = currentCompany();
    middleware(req, res, (err) => runInCompany(company, () => next(err)));
  };
}
