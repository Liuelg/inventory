/** Only the named fields that were sent, so nothing else can be set. */
export function pick(body, fields) {
  return Object.fromEntries(
    fields.filter((key) => body?.[key] !== undefined).map((key) => [key, body[key]])
  )
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/** Wraps an async handler and turns its errors into answers. */
export const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res)
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message })
    if (err.name === "ValidationError") {
      const [first] = Object.values(err.errors ?? {})
      return res.status(400).json({ message: first?.message ?? err.message })
    }
    if (err.name === "CastError") return res.status(400).json({ message: `Invalid ${err.path}` })
    if (err.code === 11000) {
      const [value] = Object.values(err.keyValue ?? {})
      return res.status(409).json({ message: `"${value}" already exists` })
    }
    console.error(err)
    res.status(500).json({ message: "Something went wrong on the server" })
  }
}

export function found(doc, name) {
  if (!doc) throw new HttpError(404, `${name} not found`)
  return doc
}
