// Format price as Turkish format: 1.234,56
export function formatPriceTR(value: string | number): string {
  // Remove all non-numeric characters except comma and dot
  const numericValue = String(value).replace(/[^\d,.-]/g, "")

  // Parse to number (handle both comma and dot as decimal separator)
  const parsed = Number.parseFloat(numericValue.replace(/\./g, "").replace(",", "."))

  if (isNaN(parsed)) return ""

  // Format with Turkish locale
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(parsed)
}

// Parse Turkish formatted price to number
export function parsePriceTR(value: string): number {
  // Remove dots (thousand separator) and replace comma with dot (decimal)
  const normalized = value.replace(/\./g, "").replace(",", ".")
  return Number.parseFloat(normalized) || 0
}

// Format as currency display
export function formatCurrency(price: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 2,
  }).format(price)
}

// Format phone number as Turkish format: 0532 000 00 00
export function formatPhoneTR(value: string): string {
  // Remove all non-numeric characters
  const digits = value.replace(/\D/g, "")

  // Limit to 11 digits
  const limited = digits.slice(0, 11)

  // Format as: 0XXX XXX XX XX
  if (limited.length <= 4) {
    return limited
  } else if (limited.length <= 7) {
    return `${limited.slice(0, 4)} ${limited.slice(4)}`
  } else if (limited.length <= 9) {
    return `${limited.slice(0, 4)} ${limited.slice(4, 7)} ${limited.slice(7)}`
  } else {
    return `${limited.slice(0, 4)} ${limited.slice(4, 7)} ${limited.slice(7, 9)} ${limited.slice(9)}`
  }
}

// Parse formatted phone to raw digits
export function parsePhoneTR(value: string): string {
  return value.replace(/\D/g, "")
}
