"use client"

import type React from "react"
import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Plus, Upload, X, Building2, Users, CreditCard, FileText, Save, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient, type CompanySettings, type Representative } from "@/lib/supabase"
import { formatPhoneTR } from "@/lib/format"

export function CompanySettingsForm() {
  const [settings, setSettings] = useState<CompanySettings | null>(null)
  const [representatives, setRepresentatives] = useState<Representative[]>([])
  const [newRepName, setNewRepName] = useState("")
  const [newRepPhone, setNewRepPhone] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("company")
  const [userId, setUserId] = useState<string | null>(null)
  const [logoKey, setLogoKey] = useState(0)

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
    const [settingsRes, repsRes] = await Promise.all([
      supabase.from("company_settings").select("*").single(),
      supabase.from("representatives").select("*"),
    ])

    if (settingsRes.data) setSettings(settingsRes.data)
    if (repsRes.data) setRepresentatives(repsRes.data)
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !settings) return

    const formData = new FormData()
    formData.append("file", file)

    const response = await fetch("/api/upload", { method: "POST", body: formData })

    if (response.ok) {
      const { url } = await response.json()
      setSettings({ ...settings, logo_url: url })
      setLogoKey((prev) => prev + 1)
      toast({ title: "Logo yüklendi" })
    }
  }

  async function handleSave() {
    if (!settings) return
    setIsLoading(true)

    const { error } = await supabase
      .from("company_settings")
      .update({
        company_name: settings.company_name,
        logo_url: settings.logo_url,
        phone: settings.phone,
        email: settings.email,
        address: settings.address,
        iban: settings.iban,
        proposal_header_note: settings.proposal_header_note,
        proposal_footer_note: settings.proposal_footer_note,
      })
      .eq("id", settings.id)

    setIsLoading(false)

    if (!error) {
      toast({ title: "Başarılı", description: "Ayarlar kaydedildi" })
    } else {
      toast({ title: "Hata", description: "Kaydedilemedi", variant: "destructive" })
    }
  }

  async function addRepresentative() {
    if (!newRepName.trim()) return

    const { error } = await supabase.from("representatives").insert({
      name: newRepName,
      phone: newRepPhone || null,
      user_id: userId,
    })

    if (!error) {
      setNewRepName("")
      setNewRepPhone("")
      fetchData()
      toast({ title: "Temsilci eklendi" })
    }
  }

  async function removeRepresentative(id: string) {
    await supabase.from("representatives").delete().eq("id", id)
    fetchData()
    toast({ title: "Temsilci silindi" })
  }

  function handlePhoneChange(value: string, setter: (val: string) => void) {
    setter(formatPhoneTR(value))
  }

  if (!settings) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-foreground border-t-transparent" />
      </div>
    )
  }

  const tabs = [
    { id: "company", label: "Şirket", icon: Building2 },
    { id: "team", label: "Ekip", icon: Users },
    { id: "payment", label: "Ödeme", icon: CreditCard },
    { id: "notes", label: "Notlar", icon: FileText },
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card transition-colors hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold">Ayarlar</h1>
              <p className="text-xs text-muted-foreground">Şirket bilgilerinizi yönetin</p>
            </div>
          </div>

          <Button onClick={handleSave} disabled={isLoading} className="gap-2 rounded-lg bg-primary hover:bg-primary/90">
            <Save className="h-4 w-4" />
            {isLoading ? "Kaydediliyor..." : "Kaydet"}
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex gap-2 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? "bg-foreground text-background"
                  : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Company Tab */}
        {activeTab === "company" && (
          <div className="animate-fade-in space-y-6">
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="mb-6 text-lg font-semibold">Şirket Bilgileri</h3>

              <div className="mb-6">
                <Label className="text-sm font-medium">Şirket Logosu</Label>
                <div className="mt-3 flex items-center gap-4">
                  <div className="relative h-20 w-40 overflow-hidden rounded-lg border border-border bg-muted">
                    {settings.logo_url ? (
                      <Image
                        key={logoKey}
                        src={settings.logo_url || "/placeholder.svg"}
                        alt="Logo"
                        fill
                        className="object-contain p-2"
                        unoptimized
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Building2 className="h-8 w-8 text-muted-foreground/30" />
                      </div>
                    )}
                    {settings.logo_url && (
                      <div className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-foreground">
                        <Check className="h-3 w-3 text-background" />
                      </div>
                    )}
                  </div>
                  <label className="cursor-pointer">
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted">
                      <Upload className="h-4 w-4" />
                      {settings.logo_url ? "Logo Değiştir" : "Logo Yükle"}
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  </label>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label className="text-sm font-medium">Şirket Adı</Label>
                  <Input
                    value={settings.company_name}
                    onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                    className="mt-1.5 rounded-lg"
                    placeholder="Şirket adınız"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">E-posta</Label>
                  <Input
                    type="email"
                    value={settings.email || ""}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                    className="mt-1.5 rounded-lg"
                    placeholder="info@sirket.com"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Telefon</Label>
                  <Input
                    value={settings.phone || ""}
                    onChange={(e) => setSettings({ ...settings, phone: formatPhoneTR(e.target.value) })}
                    className="mt-1.5 rounded-lg"
                    placeholder="0532 000 00 00"
                    maxLength={14}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-sm font-medium">Adres</Label>
                  <Textarea
                    value={settings.address || ""}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                    className="mt-1.5 rounded-lg"
                    rows={2}
                    placeholder="Şirket adresi"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Team Tab */}
        {activeTab === "team" && (
          <div className="animate-fade-in space-y-6">
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="mb-6 text-lg font-semibold">Satış Temsilcileri</h3>

              {/* Add New Rep */}
              <div className="mb-6 flex flex-col gap-3 sm:flex-row">
                <Input
                  placeholder="Temsilci adı"
                  value={newRepName}
                  onChange={(e) => setNewRepName(e.target.value)}
                  className="flex-1 rounded-lg"
                />
                <Input
                  placeholder="0532 000 00 00"
                  value={newRepPhone}
                  onChange={(e) => setNewRepPhone(formatPhoneTR(e.target.value))}
                  className="flex-1 rounded-lg"
                  maxLength={14}
                />
                <Button onClick={addRepresentative} className="gap-2 rounded-lg bg-primary hover:bg-primary/90">
                  <Plus className="h-4 w-4" />
                  Ekle
                </Button>
              </div>

              {/* Rep List */}
              <div className="space-y-2">
                {representatives.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground font-semibold text-background">
                        {rep.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium">{rep.name}</p>
                        {rep.phone && <p className="text-sm text-muted-foreground">{rep.phone}</p>}
                      </div>
                    </div>
                    <button
                      onClick={() => removeRepresentative(rep.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {representatives.length === 0 && (
                  <div className="py-8 text-center text-sm text-muted-foreground">Henüz temsilci eklenmemiş</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Payment Tab */}
        {activeTab === "payment" && (
          <div className="animate-fade-in space-y-6">
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="mb-6 text-lg font-semibold">Ödeme Bilgileri</h3>

              <div>
                <Label className="text-sm font-medium">IBAN Bilgileri</Label>
                <Textarea
                  value={settings.iban || ""}
                  onChange={(e) => setSettings({ ...settings, iban: e.target.value })}
                  className="mt-1.5 rounded-lg font-mono"
                  rows={3}
                  placeholder="TR00 0000 0000 0000 0000 0000 00&#10;Banka: ...&#10;Hesap Sahibi: ..."
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Bu bilgiler teklif PDF&apos;lerinde görüntülenecektir
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Notes Tab */}
        {activeTab === "notes" && (
          <div className="animate-fade-in space-y-6">
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="mb-6 text-lg font-semibold">Teklif Notları</h3>

              <div className="space-y-5">
                <div>
                  <Label className="text-sm font-medium">Üst Not (Header)</Label>
                  <Textarea
                    value={settings.proposal_header_note || ""}
                    onChange={(e) => setSettings({ ...settings, proposal_header_note: e.target.value })}
                    className="mt-1.5 rounded-lg"
                    rows={3}
                    placeholder="Teklif başlangıcında gösterilecek not..."
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Alt Not (Footer)</Label>
                  <Textarea
                    value={settings.proposal_footer_note || ""}
                    onChange={(e) => setSettings({ ...settings, proposal_footer_note: e.target.value })}
                    className="mt-1.5 rounded-lg"
                    rows={3}
                    placeholder="Teklif sonunda gösterilecek not..."
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
