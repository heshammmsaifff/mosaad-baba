-- ===================================================================
-- Supabase SQL: إنشاء جدول صور وسلايدات الـ Hero مع الصلاحيات (RLS)
-- للمشرفين (admin) والموظفين (employee) فقط
-- ===================================================================

-- 1. إنشاء جدول mb_hero_slides
CREATE TABLE IF NOT EXISTS public.mb_hero_slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url TEXT NOT NULL,
  title_ar TEXT,
  title_en TEXT,
  subtitle_ar TEXT,
  subtitle_en TEXT,
  kicker_ar TEXT,
  kicker_en TEXT,
  badge_ar TEXT,
  badge_en TEXT,
  cta_text_ar TEXT,
  cta_text_en TEXT,
  cta_link TEXT DEFAULT '/shop',
  -- تنسيق النصوص: لون وحجم خط العنوان والوصف (يتحكم فيه الأدمن والموظف)
  title_color TEXT CHECK (title_color IS NULL OR title_color ~* '^#[0-9a-f]{3}([0-9a-f]{3})?$'),
  title_size TEXT NOT NULL DEFAULT 'md' CHECK (title_size IN ('xs','sm','md','lg','xl')),
  subtitle_color TEXT CHECK (subtitle_color IS NULL OR subtitle_color ~* '^#[0-9a-f]{3}([0-9a-f]{3})?$'),
  subtitle_size TEXT NOT NULL DEFAULT 'md' CHECK (subtitle_size IN ('xs','sm','md','lg','xl')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. تفعيل نظام حماية الصفوف (Row Level Security - RLS)
ALTER TABLE public.mb_hero_slides ENABLE ROW LEVEL SECURITY;

-- 3. سياسة القراءة (SELECT):
-- مسموح للعامة (anon + authenticated) رؤية السلايدات المفعلة فقط (is_active = true)
-- والمشرفون والموظفون يمكنهم رؤية جميع السلايدات (المفعلة وغير المفعلة)
CREATE POLICY "Public can view active hero slides"
ON public.mb_hero_slides
FOR SELECT
USING (
  is_active = true
  OR (
    auth.role() = 'authenticated'
    AND EXISTS (
      SELECT 1 FROM public.mb_profiles
      WHERE mb_profiles.id = auth.uid()
        AND mb_profiles.role IN ('admin', 'employee')
    )
  )
);

-- 4. سياسة الإضافة (INSERT):
-- للمشرفين والموظفين فقط
CREATE POLICY "Staff can insert hero slides"
ON public.mb_hero_slides
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.mb_profiles
    WHERE mb_profiles.id = auth.uid()
      AND mb_profiles.role IN ('admin', 'employee')
  )
);

-- 5. سياسة التعديل (UPDATE):
-- للمشرفين والموظفين فقط
CREATE POLICY "Staff can update hero slides"
ON public.mb_hero_slides
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.mb_profiles
    WHERE mb_profiles.id = auth.uid()
      AND mb_profiles.role IN ('admin', 'employee')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.mb_profiles
    WHERE mb_profiles.id = auth.uid()
      AND mb_profiles.role IN ('admin', 'employee')
  )
);

-- 6. سياسة الحذف (DELETE):
-- للمشرفين والموظفين فقط
CREATE POLICY "Staff can delete hero slides"
ON public.mb_hero_slides
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.mb_profiles
    WHERE mb_profiles.id = auth.uid()
      AND mb_profiles.role IN ('admin', 'employee')
  )
);

-- 7. إنشاء فهرس لتحسين سرعة الاستعلام والترتيب
CREATE INDEX IF NOT EXISTS idx_mb_hero_slides_active_sort
ON public.mb_hero_slides (is_active, sort_order ASC, created_at DESC);

-- 8. دالة وتريجر لتحديث updated_at تلقائياً عند أي تعديل
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_mb_hero_slides_updated_at ON public.mb_hero_slides;
CREATE TRIGGER tr_mb_hero_slides_updated_at
BEFORE UPDATE ON public.mb_hero_slides
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- 9. (اختياري) إضافة بيانات السلايدات
-- يمكنك إضافة شرائح بصور سحابية (Cloudinary) مباشرة عبر لوحة التحكم: /dashboard/hero
-- إذا لم توجد شرائح مضافة، ستظهر الواجهة تلقائياً بخلفية سوداء أنيقة.
