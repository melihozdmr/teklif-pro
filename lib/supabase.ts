import { createBrowserClient } from "@supabase/ssr"

let supabaseInstance: ReturnType<typeof createBrowserClient> | null = null

export function getSupabaseBrowserClient() {
  if (supabaseInstance) return supabaseInstance

  supabaseInstance = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  return supabaseInstance
}

// Types
export type User = {
  id: string
  email: string
}

export type Product = {
  id: string
  name: string
  image_url: string | null
  price: number
  discounted_price: number | null
  category_id: string | null
  user_id: string
  created_at: string
  updated_at: string
}

export type ProductCategory = {
  id: string
  name: string
  user_id: string
}

export type Representative = {
  id: string
  name: string
  phone: string | null
  user_id: string
}

export type CompanySettings = {
  id: string
  company_name: string
  logo_url: string | null
  phone: string | null
  email: string | null
  address: string | null
  iban: string | null
  proposal_header_note: string | null
  proposal_footer_note: string | null
  user_id: string
}

export type Proposal = {
  id: string
  proposal_number: string
  customer_name: string
  representative_id: string | null
  subtotal: number
  total_discount: number
  grand_total: number
  status: "pending" | "sold" | "cancelled"
  created_at: string
  user_id: string
  representative?: Representative | null
}

export type ProposalItem = {
  id: string
  proposal_id: string
  product_id: string | null
  product_name: string
  product_image_url: string | null
  unit_price: number
  quantity: number
  total_price: number
}
