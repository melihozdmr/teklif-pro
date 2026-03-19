"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Package, FileText, FolderOpen, Settings, TrendingUp, ArrowRight, LogOut, User } from "lucide-react"
import { getSupabaseBrowserClient } from "@/lib/supabase"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"

export function Dashboard() {
  const [stats, setStats] = useState({ totalProposals: 0, totalConversions: 0, conversionRate: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const supabase = getSupabaseBrowserClient()
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    async function fetchData() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserEmail(user.email || null)
      }

      const { count: totalProposals } = await supabase.from("proposals").select("*", { count: "exact", head: true })
      const { count: totalConversions } = await supabase
        .from("proposals")
        .select("*", { count: "exact", head: true })
        .eq("status", "sold")

      const total = totalProposals || 0
      const conversions = totalConversions || 0
      const rate = total > 0 ? Math.round((conversions / total) * 100) : 0

      setStats({
        totalProposals: total,
        totalConversions: conversions,
        conversionRate: rate,
      })
      setIsLoading(false)
    }
    fetchData()
  }, [supabase])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    toast({
      title: "Çıkış yapıldı",
      description: "Güvenli bir şekilde çıkış yaptınız",
    })
    router.push("/giris")
    router.refresh()
  }

  const menuItems = [
    {
      title: "Ürün Yönetimi",
      description: "Ürünlerinizi ekleyin ve düzenleyin",
      icon: Package,
      href: "/urunler",
    },
    {
      title: "Teklif Oluştur",
      description: "Yeni profesyonel teklif hazırlayın",
      icon: FileText,
      href: "/teklif-olustur",
      isPrimary: true,
    },
    {
      title: "Tekliflerim",
      description: "Tüm tekliflerinizi görüntüleyin",
      icon: FolderOpen,
      href: "/tekliflerim",
    },
    {
      title: "Ayarlar",
      description: "Şirket bilgilerinizi yönetin",
      icon: Settings,
      href: "/ayarlar",
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground">
              <FileText className="h-5 w-5 text-background" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Teklif Pro</h1>
              <p className="text-xs text-muted-foreground">Profesyonel Teklif Sistemi</p>
            </div>
          </div>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 transition-colors hover:bg-muted">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground">
                  <User className="h-4 w-4 text-background" />
                </div>
                <span className="hidden text-sm font-medium text-foreground sm:block">
                  {userEmail ? userEmail.split("@")[0] : "Kullanıcı"}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-3 py-2">
                <p className="text-sm font-medium">{userEmail?.split("@")[0]}</p>
                <p className="text-xs text-muted-foreground truncate">{userEmail}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/ayarlar" className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  Ayarlar
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Çıkış Yap
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="mb-10 animate-fade-in">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Hoş Geldiniz{userEmail ? `, ${userEmail.split("@")[0]}` : ""}
          </h2>
          <p className="mt-1 text-muted-foreground">Tekliflerinizi yönetin ve satışlarınızı takip edin</p>
        </div>

        <div className="mb-10 grid gap-4 sm:grid-cols-3 stagger-children">
          {/* Total Proposals - Primary */}
          <div className="rounded-xl bg-primary p-6 text-primary-foreground">
            <p className="text-sm font-medium text-primary-foreground/80">Toplam Teklif</p>
            <p className="mt-2 text-4xl font-bold tabular-nums">{isLoading ? "—" : stats.totalProposals}</p>
            <div className="mt-3 flex items-center gap-1 text-sm text-primary-foreground/70">
              <FileText className="h-4 w-4" />
              <span>Tüm teklifler</span>
            </div>
          </div>

          {/* Conversions - Gray card */}
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm font-medium text-muted-foreground">Satın Alımlar</p>
            <p className="mt-2 text-4xl font-bold tabular-nums text-foreground">
              {isLoading ? "—" : stats.totalConversions}
            </p>
            <div className="mt-3 flex items-center gap-1 text-sm text-muted-foreground">
              <TrendingUp className="h-4 w-4" />
              <span>Başarılı dönüşümler</span>
            </div>
          </div>

          {/* Conversion Rate */}
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm font-medium text-muted-foreground">Dönüşüm Oranı</p>
            <p className="mt-2 text-4xl font-bold tabular-nums text-foreground">
              {isLoading ? "—" : `%${stats.conversionRate}`}
            </p>
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-foreground transition-all duration-500"
                  style={{ width: `${stats.conversionRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-6">
          <h3 className="mb-4 text-lg font-semibold text-foreground">Hızlı İşlemler</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 stagger-children">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border border-border bg-card p-6 transition-all duration-200 hover:border-foreground/20 hover:shadow-sm"
            >
              <div
                className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg ${
                  item.isPrimary ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                }`}
              >
                <item.icon className="h-5 w-5" />
              </div>

              <h3 className="mb-1 font-semibold text-foreground">{item.title}</h3>
              <p className="mb-4 text-sm text-muted-foreground">{item.description}</p>

              <div className="flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                <span>Başla</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 animate-slide-up">
          <div className="rounded-xl bg-foreground p-8 text-background">
            <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
              <div>
                <h3 className="text-xl font-semibold">Yeni teklif oluşturmaya hazır mısınız?</h3>
                <p className="mt-1 text-background/70">Profesyonel teklifler ile satışlarınızı artırın</p>
              </div>
              <Link
                href="/teklif-olustur"
                className="inline-flex items-center gap-2 rounded-lg bg-background px-6 py-3 font-semibold text-foreground transition-colors hover:bg-background/90"
              >
                <FileText className="h-5 w-5" />
                Teklif Oluştur
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
