"use client"

import type React from "react"
import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Plus, Pencil, Trash2, Package, Search, ImageIcon, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient, type Product, type ProductCategory } from "@/lib/supabase"
import { formatPriceTR, parsePriceTR, formatCurrency } from "@/lib/format"

export function ProductManagement() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    discounted_price: "",
    category_id: "",
    image_url: "",
  })
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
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
      fetchProducts()
      fetchCategories()
    }
    init()
  }, [])

  async function fetchProducts() {
    const { data } = await supabase.from("products").select("*").order("created_at", { ascending: false })
    if (data) setProducts(data)
  }

  async function fetchCategories() {
    const { data } = await supabase.from("product_categories").select("*")
    if (data) setCategories(data)
  }

  async function handleImageUpload(file: File): Promise<string | null> {
    const formData = new FormData()
    formData.append("file", file)

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    })

    if (response.ok) {
      const { url } = await response.json()
      return url
    }
    return null
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      setImageFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  function handlePriceChange(value: string, field: "price" | "discounted_price") {
    // Allow typing numbers and formatting characters
    const cleaned = value.replace(/[^\d.,]/g, "")
    setFormData({ ...formData, [field]: cleaned })
  }

  function handlePriceBlur(field: "price" | "discounted_price") {
    const value = formData[field]
    if (value) {
      const parsed = parsePriceTR(value)
      if (parsed > 0) {
        setFormData({ ...formData, [field]: formatPriceTR(parsed) })
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)

    let imageUrl = formData.image_url

    if (imageFile) {
      const uploadedUrl = await handleImageUpload(imageFile)
      if (uploadedUrl) imageUrl = uploadedUrl
    }

    const productData = {
      name: formData.name,
      price: parsePriceTR(formData.price) || 0,
      discounted_price: formData.discounted_price ? parsePriceTR(formData.discounted_price) : null,
      category_id: formData.category_id || null,
      image_url: imageUrl || null,
      user_id: userId,
    }

    if (editingProduct) {
      const { user_id, ...updateData } = productData
      const { error } = await supabase.from("products").update(updateData).eq("id", editingProduct.id)
      if (!error) {
        toast({ title: "Başarılı", description: "Ürün güncellendi" })
      }
    } else {
      const { error } = await supabase.from("products").insert(productData)
      if (!error) {
        toast({ title: "Başarılı", description: "Ürün eklendi" })
      }
    }

    setIsLoading(false)
    setIsOpen(false)
    resetForm()
    fetchProducts()
  }

  async function handleDelete(id: string) {
    if (!confirm("Bu ürünü silmek istediğinizden emin misiniz?")) return

    const { error } = await supabase.from("products").delete().eq("id", id)
    if (!error) {
      toast({ title: "Silindi", description: "Ürün başarıyla silindi" })
      fetchProducts()
    }
  }

  function resetForm() {
    setFormData({ name: "", price: "", discounted_price: "", category_id: "", image_url: "" })
    setEditingProduct(null)
    setImageFile(null)
    setImagePreview(null)
  }

  function openEditDialog(product: Product) {
    setEditingProduct(product)
    setFormData({
      name: product.name,
      price: formatPriceTR(product.price),
      discounted_price: product.discounted_price ? formatPriceTR(product.discounted_price) : "",
      category_id: product.category_id || "",
      image_url: product.image_url || "",
    })
    setImagePreview(product.image_url || null)
    setIsOpen(true)
  }

  const filteredProducts = products.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()))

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
              <h1 className="text-lg font-semibold">Ürün Yönetimi</h1>
              <p className="text-xs text-muted-foreground">{products.length} ürün</p>
            </div>
          </div>

          <Dialog
            open={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open)
              if (!open) resetForm()
            }}
          >
            <DialogTrigger asChild>
              <Button className="gap-2 rounded-lg bg-primary hover:bg-primary/90">
                <Plus className="h-4 w-4" />
                Yeni Ürün
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md rounded-xl">
              <DialogHeader>
                <DialogTitle className="text-xl">{editingProduct ? "Ürünü Düzenle" : "Yeni Ürün Ekle"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Image Upload */}
                <div>
                  <Label className="text-sm font-medium">Ürün Görseli</Label>
                  <div className="mt-2">
                    {imagePreview ? (
                      <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted">
                        <Image src={imagePreview || "/placeholder.svg"} alt="Preview" fill className="object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setImagePreview(null)
                            setImageFile(null)
                            setFormData({ ...formData, image_url: "" })
                          }}
                          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-foreground/80 text-background transition-colors hover:bg-foreground"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex aspect-video w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/50 transition-colors hover:border-foreground/30 hover:bg-muted">
                        <ImageIcon className="mb-2 h-8 w-8 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Görsel yükle</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                      </label>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="name" className="text-sm font-medium">
                    Ürün Adı
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="mt-1.5 rounded-lg"
                    placeholder="Ürün adını girin"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="price" className="text-sm font-medium">
                      Fiyat (₺)
                    </Label>
                    <Input
                      id="price"
                      value={formData.price}
                      onChange={(e) => handlePriceChange(e.target.value, "price")}
                      onBlur={() => handlePriceBlur("price")}
                      className="mt-1.5 rounded-lg"
                      placeholder="1.234,56"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="discounted_price" className="text-sm font-medium">
                      İndirimli (₺)
                    </Label>
                    <Input
                      id="discounted_price"
                      value={formData.discounted_price}
                      onChange={(e) => handlePriceChange(e.target.value, "discounted_price")}
                      onBlur={() => handlePriceBlur("discounted_price")}
                      className="mt-1.5 rounded-lg"
                      placeholder="1.000,00"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium">Kategori</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                  >
                    <SelectTrigger className="mt-1.5 rounded-lg">
                      <SelectValue placeholder="Kategori seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="submit"
                  className="w-full rounded-lg bg-primary py-5 hover:bg-primary/90"
                  disabled={isLoading}
                >
                  {isLoading ? "Kaydediliyor..." : editingProduct ? "Güncelle" : "Ürün Ekle"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Ürün ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-12 rounded-lg border-border bg-card pl-11"
            />
          </div>
        </div>

        {/* Products Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 stagger-children">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="group overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:border-foreground/20 hover:shadow-sm"
              >
                {/* Image */}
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
                      <Package className="h-12 w-12 text-muted-foreground/30" />
                    </div>
                  )}
                  {/* Discount Badge */}
                  {product.discounted_price && (
                    <div className="absolute left-3 top-3 rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background">
                      İndirimli
                    </div>
                  )}
                  {/* Actions */}
                  <div className="absolute right-2 top-2 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      onClick={() => openEditDialog(product)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-card border border-border shadow-sm transition-colors hover:bg-muted"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-card border border-border shadow-sm transition-colors hover:bg-destructive hover:text-destructive-foreground hover:border-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4">
                  <h3 className="line-clamp-2 font-medium text-foreground">{product.name}</h3>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-lg font-bold text-foreground">
                      {formatCurrency(product.discounted_price || product.price)}
                    </span>
                    {product.discounted_price && (
                      <span className="text-sm text-muted-foreground line-through">
                        {formatCurrency(product.price)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
              <Package className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">Ürün bulunamadı</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {searchQuery ? "Aramanızla eşleşen ürün yok" : "İlk ürününüzü ekleyerek başlayın"}
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
