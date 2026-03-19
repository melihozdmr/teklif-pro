-- User-based RLS policies için tabloları güncelle
-- Her tabloya user_id kolonu ekle

ALTER TABLE company_settings ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE representatives ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE product_categories ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Mevcut public politikaları kaldır
DROP POLICY IF EXISTS "Allow public access to company_settings" ON company_settings;
DROP POLICY IF EXISTS "Allow public access to representatives" ON representatives;
DROP POLICY IF EXISTS "Allow public access to product_categories" ON product_categories;
DROP POLICY IF EXISTS "Allow public access to products" ON products;
DROP POLICY IF EXISTS "Allow public access to proposals" ON proposals;
DROP POLICY IF EXISTS "Allow public access to proposal_items" ON proposal_items;

-- Company Settings - Kullanıcı bazlı erişim
CREATE POLICY "Users can view own company_settings"
  ON company_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own company_settings"
  ON company_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own company_settings"
  ON company_settings FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own company_settings"
  ON company_settings FOR DELETE
  USING (auth.uid() = user_id);

-- Representatives - Kullanıcı bazlı erişim
CREATE POLICY "Users can view own representatives"
  ON representatives FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own representatives"
  ON representatives FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own representatives"
  ON representatives FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own representatives"
  ON representatives FOR DELETE
  USING (auth.uid() = user_id);

-- Product Categories - Kullanıcı bazlı erişim
CREATE POLICY "Users can view own product_categories"
  ON product_categories FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own product_categories"
  ON product_categories FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own product_categories"
  ON product_categories FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own product_categories"
  ON product_categories FOR DELETE
  USING (auth.uid() = user_id);

-- Products - Kullanıcı bazlı erişim
CREATE POLICY "Users can view own products"
  ON products FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own products"
  ON products FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own products"
  ON products FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own products"
  ON products FOR DELETE
  USING (auth.uid() = user_id);

-- Proposals - Kullanıcı bazlı erişim
CREATE POLICY "Users can view own proposals"
  ON proposals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own proposals"
  ON proposals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own proposals"
  ON proposals FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own proposals"
  ON proposals FOR DELETE
  USING (auth.uid() = user_id);

-- Proposal Items - Proposal üzerinden erişim kontrolü
CREATE POLICY "Users can view own proposal_items"
  ON proposal_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM proposals
      WHERE proposals.id = proposal_items.proposal_id
      AND proposals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own proposal_items"
  ON proposal_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM proposals
      WHERE proposals.id = proposal_items.proposal_id
      AND proposals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own proposal_items"
  ON proposal_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM proposals
      WHERE proposals.id = proposal_items.proposal_id
      AND proposals.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own proposal_items"
  ON proposal_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM proposals
      WHERE proposals.id = proposal_items.proposal_id
      AND proposals.user_id = auth.uid()
    )
  );

-- Yeni kullanıcı için otomatik company_settings oluşturma fonksiyonu
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.company_settings (user_id, company_name)
  VALUES (NEW.id, '');
  
  -- Varsayılan kategoriler ekle
  INSERT INTO public.product_categories (user_id, name) VALUES
    (NEW.id, 'Bilgisayar'),
    (NEW.id, 'Yazıcı'),
    (NEW.id, 'Program'),
    (NEW.id, 'Diğerleri');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger oluştur (varsa önce sil)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
