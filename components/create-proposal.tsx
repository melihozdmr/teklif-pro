"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Minus, Plus, X, Search, Package, ShoppingBag, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient, type Product, type ProductCategory, type Representative } from "@/lib/supabase"
import { formatCurrency } from "@/lib/format"

type CartItem = {
  product: Product
  quantity: number
  unitPrice: number
  total: number
}

export function CreateProposal() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [representatives, setRepresentatives] = useState<Representative[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [cart, setCart] = useState<CartItem[]>([])
  const [customerName, setCustomerName] = useState("")
  const [selectedRep, setSelectedRep] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  const supabase = getSupabaseBrowserClient()
  const { toast } = useToast()

  useEffect(() => {
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
      }
      fetchData()
    }
    init()
  }, [])

  async function fetchData() {
    const [productsRes, categoriesRes, repsRes] = await Promise.all([
      supabase.from("products").select("*").order("name"),
      supabase.from("product_categories").select("*"),
      supabase.from("representatives").select("*"),
    ])

    if (productsRes.data) setProducts(productsRes.data)
    if (categoriesRes.data) setCategories(categoriesRes.data)
    if (repsRes.data) setRepresentatives(repsRes.data)
  }

  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === "all" || p.category_id === selectedCategory
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  function addToCart(product: Product) {
    const existing = cart.find((item) => item.product.id === product.id)
    const unitPrice = product.discounted_price || product.price

    if (existing) {
      setCart(
        cart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.unitPrice }
            : item,
        ),
      )
    } else {
      setCart([...cart, { product, quantity: 1, unitPrice, total: unitPrice }])
    }
    toast({ title: "Sepete eklendi", description: product.name })
  }

  function updateQuantity(productId: string, delta: number) {
    setCart(
      cart
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = Math.max(0, item.quantity + delta)
            return { ...item, quantity: newQty, total: newQty * item.unitPrice }
          }
          return item
        })
        .filter((item) => item.quantity > 0),
    )
  }

  function removeFromCart(productId: string) {
    setCart(cart.filter((item) => item.product.id !== productId))
  }

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  const totalDiscount = cart.reduce(
    (sum, item) =>
      sum + (item.product.discounted_price ? (item.product.price - item.product.discounted_price) * item.quantity : 0),
    0,
  )
  const grandTotal = subtotal - totalDiscount

  async function createProposal() {
    if (!customerName.trim()) {
      toast({ title: "Hata", description: "Firma adı giriniz", variant: "destructive" })
      return
    }
    if (cart.length === 0) {
      toast({ title: "Hata", description: "Sepete ürün ekleyin", variant: "destructive" })
      return
    }

    setIsCreating(true)

    const proposalNumber = `#${Math.random().toString(36).substring(2, 10)}`

    const { data: proposal, error } = await supabase
      .from("proposals")
      .insert({
        proposal_number: proposalNumber,
        customer_name: customerName,
        representative_id: selectedRep || null,
        subtotal,
        total_discount: totalDiscount,
        grand_total: grandTotal,
        status: "pending",
        user_id: userId,
      })
      .select()
      .single()

    if (error || !proposal) {
      toast({ title: "Hata", description: "Teklif oluşturulamadı", variant: "destructive" })
      setIsCreating(false)
      return
    }

    const items = cart.map((item) => ({
      proposal_id: proposal.id,
      product_id: item.product.id,
      product_name: item.product.name,
      product_image_url: item.product.image_url,
      unit_price: item.unitPrice,
      quantity: item.quantity,
      total_price: item.total,
    }))

    await supabase.from("proposal_items").insert(items)

    toast({ title: "Başarılı!", description: "Teklif oluşturuldu" })
    window.open(`/api/proposal-pdf/${proposal.id}`, "_blank")

    setCart([])
    setCustomerName("")
    setSelectedRep("")
    setIsCreating(false)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card transition-colors hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold">Teklif Oluştur</h1>
              <p className="text-xs text-muted-foreground">Yeni teklif hazırlayın</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/tekliflerim">
              <Button variant="outline" size="sm" className="rounded-lg bg-transparent">
                Geçmiş
              </Button>
            </Link>
            <Link href="/ayarlar">
              <Button variant="outline" size="sm" className="rounded-lg bg-transparent">
                Ayarlar
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Left - Cart (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            {/* Customer Info Card */}
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="mb-4 font-semibold text-foreground">Müşteri Bilgileri</h3>
              <div className="space-y-4">
                <div>
                  <Label className="text-xs font-medium text-muted-foreground">Firma Adı</Label>
                  <Input
                    placeholder="Firma adını girin"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1.5 rounded-lg"
                  />
                </div>
                <div>
                  <Label className="text-xs font-medium text-muted-foreground">Satış Temsilcisi</Label>
                  <Select value={selectedRep} onValueChange={setSelectedRep}>
                    <SelectTrigger className="mt-1.5 rounded-lg">
                      <SelectValue placeholder="Temsilci seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      {representatives.map((rep) => (
                        <SelectItem key={rep.id} value={rep.id}>
                          {rep.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Cart */}
            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border p-4">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-foreground" />
                  <h3 className="font-semibold">Sepet</h3>
                </div>
                <span className="rounded-md bg-muted px-2.5 py-0.5 text-sm font-medium text-foreground">
                  {cart.length} ürün
                </span>
              </div>

              <div className="max-h-[320px] overflow-y-auto">
                {cart.length > 0 ? (
                  <div className="divide-y divide-border">
                    {cart.map((item) => (
                      <div key={item.product.id} className="flex items-center gap-3 p-4">
                        <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                          {item.product.image_url ? (
                            <Image
                              src={item.product.image_url || "/placeholder.svg"}
                              alt={item.product.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <Package className="h-6 w-6 text-muted-foreground/30" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm font-medium">{item.product.name}</p>
                          <p className="text-sm text-muted-foreground">{formatCurrency(item.unitPrice)}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => updateQuantity(item.product.id, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card transition-colors hover:bg-muted"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center text-sm font-medium">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.product.id, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card transition-colors hover:bg-muted"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="w-20 text-right">
                          <p className="text-sm font-semibold">{formatCurrency(item.total)}</p>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <ShoppingBag className="mb-3 h-10 w-10 text-muted-foreground/30" />
                    <p className="text-sm text-muted-foreground">Sepetiniz boş</p>
                    <p className="mt-1 text-xs text-muted-foreground">Ürünlere tıklayarak ekleyin</p>
                  </div>
                )}
              </div>

              {/* Summary */}
              {cart.length > 0 && (
                <div className="border-t border-border p-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Ara Toplam</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  {totalDiscount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">İskonto</span>
                      <span className="text-muted-foreground">-{formatCurrency(totalDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-border pt-3">
                    <span className="text-lg font-semibold">Toplam</span>
                    <span className="text-xl font-bold">{formatCurrency(grandTotal)}</span>
                  </div>
                </div>
              )}
            </div>

            <Button
              size="lg"
              onClick={createProposal}
              disabled={isCreating || cart.length === 0}
              className="w-full gap-2 rounded-lg bg-primary py-6 text-base hover:bg-primary/90"
            >
              <FileText className="h-5 w-5" />
              {isCreating ? "Oluşturuluyor..." : "Teklif Oluştur & İndir"}
            </Button>
          </div>

          {/* Right - Products (3 cols) */}
          <div className="lg:col-span-3">
            <div className="rounded-xl border border-border bg-card p-5">
              {/* Search & Filter */}
              <div className="mb-5 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Ürün ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="rounded-lg pl-10"
                  />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full rounded-lg sm:w-[180px]">
                    <SelectValue placeholder="Kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Ürünler</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Products Grid */}
              <div className="grid max-h-[calc(100vh-320px)] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
                {filteredProducts.map((product) => {
                  const inCart = cart.find((item) => item.product.id === product.id)
                  return (
                    <button
                      key={product.id}
                      onClick={() => addToCart(product)}
                      className={`group relative flex flex-col overflow-hidden rounded-lg border bg-card text-left transition-all hover:border-foreground/30 hover:shadow-sm ${
                        inCart ? "border-foreground ring-1 ring-foreground/20" : "border-border"
                      }`}
                    >
                      <div className="relative aspect-square bg-muted">
                        {product.image_url ? (
                          <Image
                            src={product.image_url || "/placeholder.svg"}
                            alt={product.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Package className="h-8 w-8 text-muted-foreground/30" />
                          </div>
                        )}
                        {product.discounted_price && (
                          <div className="absolute left-1.5 top-1.5 rounded-md bg-foreground px-2 py-0.5 text-[10px] font-medium text-background">
                            İndirimli
                          </div>
                        )}
                        {inCart && (
                          <div className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                            {inCart.quantity}
                          </div>
                        )}
                      </div>
                      <div className="p-2.5">
                        <p className="line-clamp-2 text-xs font-medium leading-tight">{product.name}</p>
                        <div className="mt-1.5 flex items-baseline gap-1">
                          <span className="text-sm font-bold">
                            {formatCurrency(product.discounted_price || product.price)}
                          </span>
                          {product.discounted_price && (
                            <span className="text-[10px] text-muted-foreground line-through">
                              {formatCurrency(product.price)}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>

              {filteredProducts.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Package className="mb-3 h-10 w-10 text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">Ürün bulunamadı</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
