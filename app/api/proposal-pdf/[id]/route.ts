import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const cookieStore = await cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    },
  )

  // Fetch proposal data
  const { data: proposal } = await supabase
    .from("proposals")
    .select("*, representative:representatives(*)")
    .eq("id", id)
    .single()

  if (!proposal) {
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 })
  }

  // Fetch proposal items
  const { data: items } = await supabase.from("proposal_items").select("*").eq("proposal_id", id)

  // Fetch company settings
  const { data: settings } = await supabase.from("company_settings").select("*").single()

  // Generate HTML for PDF
  const html = generateProposalHTML(proposal, items || [], settings)

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  })
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price)
}

function generateProposalHTML(proposal: any, items: any[], settings: any) {
  const date = new Date(proposal.created_at).toLocaleDateString("tr-TR")

  return `
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <title>Teklif ${proposal.proposal_number}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .logo { max-height: 60px; }
    .company-info { font-size: 12px; line-height: 1.5; }
    .top-note { background: #dc2626; color: white; padding: 10px 20px; text-align: center; font-size: 12px; margin-bottom: 30px; }
    .title-row { display: flex; justify-content: space-between; margin-bottom: 20px; }
    .customer { font-weight: bold; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th { background: #1e3a5f; color: white; padding: 10px; text-align: left; }
    td { padding: 10px; border-bottom: 1px solid #eee; }
    .product-img { width: 60px; height: 60px; object-fit: cover; }
    .totals { text-align: right; margin-bottom: 30px; }
    .totals p { margin: 5px 0; }
    .discount { color: #dc2626; }
    .grand-total { font-size: 18px; font-weight: bold; }
    .footer-logo { text-align: center; margin: 30px 0; }
    .footer-logo img { max-height: 40px; opacity: 0.5; }
    .footer-note { font-size: 10px; line-height: 1.5; }
    @media print {
      body { padding: 20px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <button class="no-print" onclick="window.print()" style="position:fixed;top:20px;right:20px;padding:10px 20px;cursor:pointer;">
    PDF Olarak İndir
  </button>

  <div class="header">
    <div>
      ${settings?.logo_url ? `<img src="${settings.logo_url}" alt="Logo" class="logo">` : ""}
      ${settings?.company_name ? `<p style="margin-top:5px;font-size:12px;">${settings.company_name}</p>` : ""}
    </div>
    <div class="company-info">
      ${settings?.address ? `<p>ADRES: ${settings.address}</p>` : ""}
      ${settings?.phone ? `<p>TEL: ${settings.phone}</p>` : ""}
      ${settings?.email ? `<p>E-POSTA: ${settings.email}</p>` : ""}
    </div>
    <div class="company-info">
      ${proposal.representative ? `<p>SATIŞ SORUMLUSU: ${proposal.representative.name}</p>` : ""}
      ${settings?.iban ? `<p>IBAN: ${settings.iban}</p>` : ""}
    </div>
  </div>

  ${settings?.proposal_header_note ? `<div class="top-note">${settings.proposal_header_note}</div>` : ""}

  <div class="title-row">
    <p class="customer">${proposal.customer_name}</p>
    <p><strong>TEKLİF FORMU</strong></p>
    <p>${date}</p>
  </div>

  <table>
    <thead>
      <tr>
        <th>Görsel</th>
        <th>Ürün Adı</th>
        <th>Miktar</th>
        <th>Birim Fiyat</th>
        <th>Toplam Fiyat</th>
      </tr>
    </thead>
    <tbody>
      ${items
        .map(
          (item) => `
        <tr>
          <td>${item.product_image_url ? `<img src="${item.product_image_url}" class="product-img">` : "-"}</td>
          <td>${item.product_name}</td>
          <td>${item.quantity}</td>
          <td>₺${formatPrice(item.unit_price)}</td>
          <td><strong>₺${formatPrice(item.total_price)}</strong></td>
        </tr>
      `,
        )
        .join("")}
    </tbody>
  </table>

  <div class="totals">
    <p>Ara Toplam: ₺${formatPrice(proposal.subtotal)}</p>
    <p class="discount">İskonto: -₺${formatPrice(proposal.total_discount)}</p>
    <p class="grand-total">Genel Toplam: ₺${formatPrice(proposal.grand_total)}</p>
  </div>

  <div class="footer-logo">
    ${settings?.logo_url ? `<img src="${settings.logo_url}" alt="Logo">` : ""}
  </div>

  ${settings?.proposal_footer_note ? `<div class="footer-note">${settings.proposal_footer_note}</div>` : ""}
</body>
</html>
  `
}
