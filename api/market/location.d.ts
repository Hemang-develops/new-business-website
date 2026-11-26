export function lookupCountry(
  apiKey: string,
  ip?: string
): Promise<{ countryCode: string; countryName: string }>

export default function handler(request: unknown, response: unknown): Promise<unknown>
