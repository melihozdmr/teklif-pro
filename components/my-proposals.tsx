"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Download, Search, FileText, CheckCircle, Clock, Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getSupabaseBrowserClient, type Proposal, type Representative } from "@/lib/supabase"

export function MyProposals() {
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [representatives, setRepresentatives] = useState<Representative[]>([])
  const [selectedRep, setSelectedRep] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  const supabase = getSupabaseBrowserClient()

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    const [proposalsRes, repsRes] = await Promise.all([
      supabase
        .from("proposals")
        .select("*, representative:representatives(*)")
        .order("created_at", { ascending: false }),
      supabase.from("representatives").select("*"),
    ])

    if (proposalsRes.data) setProposals(proposalsRes.data)
    if (repsRes.data) setRepresentatives(repsRes.data)
  }

  const filteredProposals = proposals.filter((p) => {
    const matchesRep = selectedRep === "all" || p.representative_id === selectedRep
    const matchesSearch =
      p.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.proposal_number.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || p.status === statusFilter
    return matchesRep && matchesSearch && matchesStatus
  })

  function formatPrice(price: number) {
    return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: 2 }).format(
      price,
    )
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  async function toggleStatus(proposal: Proposal) {
    const newStatus = proposal.status === "sold" ? "pending" : "sold"
    await supabase.from("proposals").update({ status: newStatus }).eq("id", proposal.id)
    fetchData()
  }

  const soldCount = proposals.filter((p) => p.status === "sold").length
  const pendingCount = proposals.filter((p) => p.status === "pending").length

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-muted transition-colors hover:bg-muted/80"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold">Tekliflerim</h1>
              <p className="text-xs text-muted-foreground">{proposals.length} teklif</p>
            </div>
          </div>

          <Link href="/teklif-olustur">
            <Button className="gap-2 rounded-xl bg-gradient-to-r from-primary to-orange-500">
              <FileText className="h-4 w-4" />
              Yeni Teklif
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Stats */}
        <div className="mb-6 flex gap-4">
          <button
            onClick={() => setStatusFilter("all")}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all ${
              statusFilter === "all"
                ? "bg-foreground text-background"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            Tümü
            <span className="rounded-full bg-background/20 px-2 py-0.5 text-xs">{proposals.length}</span>
          </button>
          <button
            onClick={() => setStatusFilter("sold")}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all ${
              statusFilter === "sold" ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            <CheckCircle className="h-4 w-4" />
            Satın Alındı
            <span className="rounded-full bg-background/20 px-2 py-0.5 text-xs">{soldCount}</span>
          </button>
          <button
            onClick={() => setStatusFilter("pending")}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all ${
              statusFilter === "pending"
                ? "bg-amber-500 text-white"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            <Clock className="h-4 w-4" />
            Beklemede
            <span className="rounded-full bg-background/20 px-2 py-0.5 text-xs">{pendingCount}</span>
          </button>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Firma veya teklif no ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-12 rounded-2xl border-border/50 bg-card pl-11 shadow-sm"
            />
          </div>
          <Select value={selectedRep} onValueChange={setSelectedRep}>
            <SelectTrigger className="h-12 w-full rounded-2xl border-border/50 bg-card shadow-sm sm:w-[200px]">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Temsilci" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tüm Temsilciler</SelectItem>
              {representatives.map((rep) => (
                <SelectItem key={rep.id} value={rep.id}>
                  {rep.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Proposals Grid */}
        {filteredProposals.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger-children">
            {filteredProposals.map((proposal) => (
              <div
                key={proposal.id}
                className="group overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="p-5">
                  <div className="mb-4 flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground">{proposal.proposal_number}</h3>
                        {proposal.status === "sold" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-600">
                            <CheckCircle className="h-3 w-3" />
                            Satın Alındı
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-600">
                            <Clock className="h-3 w-3" />
                            Beklemede
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(proposal.created_at)}</p>
                    </div>
                    <a href={`/api/proposal-pdf/${proposal.id}`} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm" className="h-8 gap-1.5 rounded-lg bg-transparent">
                        <Download className="h-3.5 w-3.5" />
                        PDF
                      </Button>
                    </a>
                  </div>

                  <div className="mb-4 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Firma</span>
                      <span className="font-medium">{proposal.customer_name}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Temsilci</span>
                      <span className="font-medium">{proposal.representative?.name || "—"}</span>
                    </div>
                    {proposal.total_discount > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">İskonto</span>
                        <span className="font-medium text-emerald-600">-{formatPrice(proposal.total_discount)}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-border/50 pt-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Toplam Tutar</p>
                      <p className="text-xl font-bold text-foreground">{formatPrice(proposal.grand_total)}</p>
                    </div>
                    <Button
                      variant={proposal.status === "sold" ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleStatus(proposal)}
                      className={`rounded-xl ${
                        proposal.status === "sold"
                          ? "bg-emerald-500 hover:bg-emerald-600"
                          : "hover:bg-emerald-500 hover:text-white"
                      }`}
                    >
                      {proposal.status === "sold" ? "Satın Alındı" : "Satın Aldı Olarak İşaretle"}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
              <FileText className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">Teklif bulunamadı</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {searchQuery || selectedRep !== "all" || statusFilter !== "all"
                ? "Filtrelere uygun teklif yok"
                : "İlk teklifinizi oluşturmaya başlayın"}
            </p>
            <Link href="/teklif-olustur" className="mt-4">
              <Button className="gap-2 rounded-xl">
                <FileText className="h-4 w-4" />
                Teklif Oluştur
              </Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}
