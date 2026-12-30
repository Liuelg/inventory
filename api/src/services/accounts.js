import Employee from "../models/Employee.js"
import User from "../models/User.js"
import { found, HttpError } from "../routes/helpers.js"

/** "0911 22-33-44" and "0911223344" are the same number when signing in. */
export const plainPhone = (phone) => String(phone).replace(/[\s()-]/g, "")

/** Name, email and phone of an account always come from its employee. */
export function accountDetails(employee) {
  const email = employee.email?.trim() || undefined
  const phone = employee.phone?.trim() ? plainPhone(employee.phone) : undefined
  if (!email && !phone) {
    throw new HttpError(400, `${employee.name} has no phone number or email to sign in with. Add one in HR first.`)
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, `The email of ${employee.name} is not valid. Correct it in HR.`)
  }
  if (phone && !/^\+?\d{7,15}$/.test(phone)) {
    throw new HttpError(400, `The phone number of ${employee.name} is not valid. Correct it in HR.`)
  }
  return { name: employee.name, email, phone }
}

/** Two accounts can't sign in with the same email or phone. */
export async function assertDetailsFree({ email, phone }, exceptId) {
  for (const [key, value] of Object.entries({ email, phone })) {
    if (value && await User.exists({ [key]: value, _id: { $ne: exceptId } })) {
      throw new HttpError(409, `Another account already signs in with ${value}`)
    }
  }
}

/**
 * For an employee about to be saved: checks that their account, if they have
 * one, can follow, and returns the function that updates it afterwards.
 */
export async function prepareAccountUpdate(employee, changedBy) {
  const account = await User.findOne({ employee: employee._id })
  if (!account) return async () => {}
  // Missing for accounts from before the role was kept on the employee
  if (employee.role || employee.isModified("role")) {
    if (!employee.role) {
      throw new HttpError(400, `${employee.name} has an account, so they need a role`)
    }
    const changed = employee.role !== account.role || String(employee.store ?? "") !== String(account.store ?? "")
    // HR could otherwise give themselves access to Finance
    if (changed && changedBy.role !== "admin") {
      throw new HttpError(403, "Only an admin can change the role of someone who has an account")
    }
    account.set({ role: employee.role, store: employee.store })
  }
  // Nobody signs in after leaving. If they return, an admin activates it again
  if (employee.status === "left") {
    account.is_active = false
    return () => account.save()
  }
  const details = accountDetails(employee)
  await assertDetailsFree(details, account._id)
  account.set(details)
  return () => account.save()
}

/** The employee a new or older account is for. */
export async function employeeWithoutAccount(id) {
  if (!id) throw new HttpError(400, "Choose an employee")
  const employee = found(await Employee.findById(String(id)), "Employee")
  if (employee.status !== "active") throw new HttpError(409, `${employee.name} no longer works here`)
  if (await User.exists({ employee: employee._id })) {
    throw new HttpError(409, `${employee.name} already has an account`)
  }
  return employee
}

/**
 * Ties an account from before HR to its employee. HR's details count; the
 * account only fills in what HR doesn't have. Password and history stay.
 */
export async function linkAccount(account, employeeId) {
  if (account.role === "admin") throw new HttpError(400, "An admin account can't be linked to an employee")
  if (account.employee) throw new HttpError(409, "This account is already linked to an employee")
  const employee = await employeeWithoutAccount(employeeId)
  employee.phone ||= account.phone
  employee.email ||= account.email
  if (!employee.role) employee.set({ role: account.role, store: account.store })
  if (employee.role === "sales" && !employee.store) {
    throw new HttpError(400, `Choose the store of ${employee.name} in HR first`)
  }
  const details = accountDetails(employee)
  await assertDetailsFree(details, account._id)
  await employee.save()
  account.set({ ...details, role: employee.role, store: employee.store, employee: employee._id })
  await account.save()
}
