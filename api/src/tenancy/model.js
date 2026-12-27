import mongoose from "mongoose";
import { currentCompany } from "./context.js";

const schemas = new Map();

export function companyConnection(company) {
  if (company?.isMain) return mongoose.connection;
  // Never fall back to another company's data
  if (!company?.dbName) throw new Error("No company selected for this database call");
  return mongoose.connection.useDb(company.dbName, { useCache: true });
}

/** All of a company's models. Populate needs every one of them registered. */
export function companyModels(company) {
  const connection = companyConnection(company);
  for (const [name, schema] of schemas) {
    if (!connection.models[name]) connection.model(name, schema);
  }
  return connection.models;
}

/**
 * Use instead of mongoose.model() for anything that belongs to a company.
 * Behaves like the normal model, always on the current company's database.
 */
export function companyModel(name, schema) {
  schemas.set(name, schema);
  const resolve = () => companyModels(currentCompany())[name];
  return new Proxy(function () {}, {
    get(_target, prop) {
      const Model = resolve();
      const value = Model[prop];
      return typeof value === "function" ? value.bind(Model) : value;
    },
    construct(_target, args) {
      return new (resolve())(...args);
    },
  });
}

/** Creates the collections and unique indexes of a new company. */
export async function prepareCompanyDatabase(company) {
  for (const Model of Object.values(companyModels(company))) {
    await Model.init();
  }
}
