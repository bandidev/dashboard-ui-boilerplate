# DESIGN.md — Enterprise Metronic Boilerplate Design System

> **Single Source of Truth** untuk seluruh UI/UX, token CSS, skala tipografi, ketebalan huruf, radius, spasi, kartu, form, tabel, dan drawer di codebase ini.
> **Wajib dipatuhi** oleh setiap halaman, fitur, dan modul domain (`blueprint`, `simpeg`, `perencanaan`, `keuangan`, `sekretariat`, dll.) agar 100% seragam dengan referensi asli boilerplate (`src/features/store-inventory/**` dan `src/styles/**`).

---

## 1. Fondasi CSS & Semantic Tokens

Sumber kebenaran CSS berada di:
- [`src/styles/globals.css`](src/styles/globals.css) — token warna semantik Light/Dark, radius, animasi Radix, dan utilitas container.
- [`src/styles/config.metronic.css`](src/styles/config.metronic.css) — custom font scale `text-2sm` (`13px`) dan `text-2xs` (`11px`).
- [`src/styles/layout.css`](src/styles/layout.css) — shell aplikasi (`--sidebar-width: 280px`, `--header-height: 70px`).
- [`src/lib/utils.js`](src/lib/utils.js) — `cn()` dengan `extendTailwindMerge({ extend: { conflictingClassGroups: { 'font-size': ['leading'] } } })`.

### Aturan Kritis Fondasi
1. **Jangan pernah menimpa `--font-sans` di `globals.css`** — biarkan memakai system UI font stack bawaan Tailwind v4 agar tinggi sub-pixel dan kerning identik 100% dengan demo resmi Metronic.
2. **Jangan pernah mengubah `src/lib/utils.js` kembali ke `twMerge` polos** — `conflictingClassGroups` wajib dipertahankan agar `text-xs` dan `text-2sm` tidak bertabrakan dengan `leading-none` pada `Label` dan `CardTitle`.
3. **Jangan memakai warna hex hardcode** — selalu gunakan token semantik (`bg-background`, `bg-card`, `bg-accent/50`, `bg-muted/40`, `text-foreground`, `text-mono`, `text-secondary-foreground`, `text-muted-foreground`, `border-border`, `border-input`).

### Token Warna Utama
| Token | Light | Dark | Penggunaan |
| :--- | :--- | :--- | :--- |
| `--background` | `white` | `zinc-950` | Latar utama halaman & drawer |
| `--card` | `white` | `zinc-950` | Latar permukaan `<Card>` |
| `--foreground` / `--mono` | `zinc-950` | `zinc-50` | Teks judul, nilai utama, angka metrik |
| `--secondary-foreground` | `zinc-900` | `zinc-50` | Teks isi sekunder, deskripsi kartu, label legend |
| `--muted-foreground` | `zinc-500` | `zinc-500` | Subtitle halaman, placeholder, label metadata |
| `--primary` | `blue-500` | `blue-600` | Link aktif, tab aktif, checkbox/switch aktif |
| `--mono` (Button `variant="mono"`) | `zinc-950` bg / `white` text | `zinc-300` bg / `black` text | **Tombol CTA utama halaman & tombol Simpan di Sheet** |
| `--accent` / `--muted` | `zinc-100` | `zinc-900` | Header kartu dalam sheet (`bg-accent/50`), header tabel (`bg-muted/40` / `bg-accent/60`) |
| `--border` | `oklch(94% 0.004 286.32)` | `zinc-800` | Garis tepi kartu, tabel, pemisah |
| `--input` | `zinc-200` | `zinc-800` | Garis tepi Input, Select, Button outline |
| `--success` / `--warning` / `--info` / `--destructive` | `green-500` / `yellow-500` / `violet-500` / `red-600` | sama | Status semantik (`appearance="light"` untuk badge status) |

### Skala Radius & Elevasi
| Elemen | Kelas Baku | Nilai |
| :--- | :--- | :--- |
| `<Card>` level halaman | `rounded-xl border border-border shadow-xs shadow-black/5` | `12px` |
| `<SheetContent>` / `<DialogContent>` | `rounded-lg border` | `8px` |
| `<Card>` di dalam Sheet (`<Card className="rounded-md">`) | `rounded-md` | `6px` |
| `<Input>`, `<SelectTrigger>`, `<Button>`, `<Badge size="md">` | `rounded-md` | `6px` |
| `<Badge size="sm">`, item `<SelectItem>` | `rounded-sm` | `4px` |
| Pill counter tab status | `rounded-full` | `9999px` |
| Segmen bar ringkasan (`BudgetSummaryCard` / `UserAccessSummaryCard`) | `h-2 rounded-xs` | `2px` |

---

## 2. Skala Tipografi, Ukuran Font & Ketebalan (Typography Matrix)

Aturan emas: **JANGAN pernah mencampur ukuran font secara acak (`text-2xs`, `text-xs`, `text-sm`) antar kolom sejajar.** Ikuti tabel baku ini:

| Peran Elemen | Kelas Tailwind Baku | Ukuran / Weight | Referensi Asli |
| :--- | :--- | :--- | :--- |
| **Page Title (`<h1>`)** | `text-xl font-bold text-foreground` | `20px / 700` | `product-list/page.jsx`, `customer-list/page.jsx` |
| **Page Subtitle** | `text-sm text-muted-foreground` | `14px / 400` | `product-list/page.jsx`, `order-list/page.jsx` |
| **Sheet Title (`<SheetTitle>`)** | `font-medium` (`text-base` bawaan) | `16px / 500` | `product-form-sheet.jsx`, `customer-details-sheet.jsx` |
| **Sheet Hero Heading** | `lg:text-[22px] font-semibold text-foreground leading-none` | `22px / 600` | `customer-details-sheet.jsx`, `order-details-sheet.jsx` |
| **Sheet Hero Metadata** | `text-2sm` (`font-normal text-muted-foreground` + `font-medium text-foreground` + `<BadgeDot className="bg-muted-foreground size-1" />`) | `13px / 400 & 500` | `customer-details-sheet.jsx`, `settings-sheet.jsx` |
| **Outer Card Title (`<CardTitle>`)** | `text-base font-medium` (`[data-slot='card-title']` global = `font-medium`) | `16px / 500` | `globals.css`, `card.jsx` |
| **Table Card Heading (tanpa Tab)** | `<h3 className="text-base font-semibold text-foreground leading-none">` | `16px / 600` | `tables/customer-list.jsx` |
| **Inner Sheet Card Title** | `<CardTitle className="text-2sm">` di dalam `<CardHeader className="min-h-[38px] bg-accent/50">` | `13px / 500` | `product-form-sheet.jsx` |
| **Summary Metric Utama** | `text-3xl font-semibold text-foreground tabular-nums` | `30px / 600` | `all-stock/total-asset.jsx` |
| **Summary Metric Sekunder** | `text-xl font-semibold text-foreground leading-none tabular-nums` + `text-sm font-medium text-muted-foreground` | `20px 600` + `14px 500` | `all-stock/total-asset.jsx` |
| **Summary Legend (`BadgeDot`)** | `text-sm font-normal text-secondary-foreground` + `text-sm font-semibold text-foreground ms-1` | `14px / 400 & 600` | `all-stock/total-asset.jsx` |
| **Form Field Label (`FormField`)** | `<Label className="text-xs">` (`font-medium` dari `Label`) | `12px / 500` | `product-form-sheet.jsx`, `category-form-sheet.jsx` |
| **Form Input / Select / Button `md`** | Bawaan `h-8.5 px-3 text-[0.8125rem] leading-(--text-sm--line-height)` | `34px / 13px` | `input.jsx`, `select.jsx`, `button.jsx` |
| **Form Helper / Validation Error** | `text-xs text-muted-foreground` / `text-xs font-normal text-destructive` | `12px / 400` | `form-field.jsx` |
| **DataGrid Header Cell** | Bawaan `h-10 text-[0.8125rem] font-normal text-secondary-foreground/80` | `40px / 13px / 400` | `data-grid-column-header.jsx` |
| **DataGrid Primary Cell Title** | `text-sm font-medium text-mono hover:text-primary leading-snug` (satu-satunya kolom `font-medium` sebagai *visual anchor* baris) | `14px / 500` | `team-info/members.tsx`, `tables/product-list.jsx` |
| **DataGrid Primary Cell Subtitle** | `text-xs font-normal text-secondary-foreground/80` (atau `text-muted-foreground`) | `12px / 400` | `team-info/members.tsx`, `tables/customer-list.jsx` |
| **DataGrid Standard Column Value** | `text-sm font-normal text-foreground` atau `text-sm font-normal text-secondary-foreground` (hindari `font-medium` berlebih di kolom non-primer) | `14px / 400` | `team-info/members.tsx`, `tables/customer-list.jsx` |
| **DataGrid Status Badge** | `<Badge variant={...} appearance="light">` (`size="md"` default, `h-6 rounded-md`) | `24px / 12px / 500` | `tables/customer-list.jsx`, `employees-table.jsx` |
| **CardRole Title / Subtitle / Desc / Footer** | `text-base font-medium text-mono` / `text-sm text-secondary-foreground` / `text-sm text-secondary-foreground` / `text-sm text-foreground` | `16px 500` / `14px 400` | `metronic-950/partials/cards/card-role.tsx` |
| **Sidebar Summary Key-Value Row** | `text-2sm text-secondary-foreground` (label) + `text-2sm font-medium text-foreground` (value) | `13px / 400 & 500` | `order-details-sheet.jsx`, `document-form-sheet.jsx` |

---

## 3. Blueprint Komponen Baku

### 3.1 Struktur Halaman & Page Header
```jsx
<div className="container-fluid space-y-5 lg:space-y-7.5">
  <div className="flex items-center flex-wrap gap-2.5 justify-between">
    <div className="flex flex-col gap-1">
      <h1 className="text-xl font-bold text-foreground">Judul Halaman</h1>
      <span className="text-sm text-muted-foreground">
        Ringkasan dinamis dari API (jumlah & persentase).
      </span>
    </div>

    <div className="flex items-center gap-3">
      <Button variant="outline" className="gap-2">
        <Download className="h-4 w-4" />
        Ekspor CSV
      </Button>
      <Button variant="mono" className="gap-2">
        <PlusIcon className="h-4 w-4" />
        Tambah Data
      </Button>
    </div>
  </div>
</div>
```

### 3.2 Horizontal Summary Card (`all-stock/total-asset.jsx`)
- Satu `<Card>` penuh dengan `<CardContent className="flex flex-col lg:flex-row gap-4 lg:gap-6 p-5 lg:p-7.5">`.
- **Kiri**: label `text-sm font-normal text-muted-foreground` + angka utama `text-3xl font-semibold text-foreground tabular-nums`.
- **Pemisah**: `<Separator className="hidden lg:block mx-5 h-auto" orientation="vertical" />`.
- **Kanan**:
  1. Baris headline atas: angka `text-xl font-semibold text-foreground leading-none tabular-nums` + satuan `text-sm font-medium text-muted-foreground` (`mb-2 -mt-1`).
  2. Bar proporsional segmen warna: `flex items-center gap-1 mb-2.5 w-full` dengan tiap segmen `h-2 rounded-xs`.
  3. Baris legend bawah: `flex items-center flex-wrap gap-x-5 gap-y-2 -mb-1` berisi `<BadgeDot className="opacity-100 bg-... size-2" />` + `text-sm font-normal text-secondary-foreground` + `text-sm font-semibold text-foreground ms-1`.

### 3.3 DataGrid Card dengan Status Tabs (`product-list.jsx`)
- **WAJIB 1 baris `<CardHeader className="py-3 flex-wrap gap-3">`** (jangan pernah menumpuk div tab di atas `CardHeader`!).
- **Kiri (Status Tabs)**:
  ```jsx
  <Tabs value={activeTab} onValueChange={onTabChange} className="m-0 p-0">
    <TabsList className="h-auto p-0 bg-transparent border-b-0 rounded-none -ms-[3px]">
      <div className="flex items-center gap-1 flex-wrap">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className={cn(
                'relative text-foreground px-2 hover:text-primary data-[state=active]:text-primary data-[state=active]:shadow-none',
                isActive ? 'font-medium' : 'font-normal',
              )}
            >
              <div className="flex items-center gap-2">
                {tab.label}
                <Badge
                  size="sm"
                  variant={isActive ? 'primary' : 'outline'}
                  appearance="outline"
                  className={cn('rounded-full tabular-nums', isActive ? '' : 'bg-muted/60')}
                >
                  {tab.badge}
                </Badge>
              </div>
              {isActive && (
                <div className="absolute bottom-0 left-0 right-0 h-px bg-primary -mb-[14px]" />
              )}
            </TabsTrigger>
          );
        })}
      </div>
    </TabsList>
  </Tabs>
  ```
- **Kanan (`<CardToolbar className="flex items-center gap-2 shrink-0 flex-wrap">`)**:
  - **Search**: WAJIB gunakan `<InputWrapper>` (dari `@/components/ui/input`), bukan `<div className="relative">` dengan `<Search className="absolute...">`:
    ```jsx
    <div className="w-full sm:w-[190px]">
      <InputWrapper>
        <Search />
        <Input placeholder="Cari..." value={val} onChange={...} />
        {val !== '' && (
          <Button type="button" variant="dim" className="-me-4" onClick={clear}>
            <X size={16} />
          </Button>
        )}
      </InputWrapper>
    </div>
    ```
  - **Faceted Filter**: WAJIB gunakan `<Popover>` + `<Command>` (`CommandInput`, `CommandList`, `CommandGroup`, `CommandItem` + `<Checkbox size="sm" />` + `<Label className="grow flex items-center justify-between font-normal gap-1.5 cursor-pointer">`) dengan trigger `<Button variant="outline">Nama Filter <ChevronDown className="size-4 opacity-70" /></Button>`.
  - **Column Visibility**: `<DataGridColumnVisibility table={table} trigger={<Button variant="outline"><Filter className="size-3.5" />Kolom</Button>} />`.
- **Tabel tanpa Status Tabs** (`customer-list.jsx`): gunakan `<CardHeader className="py-3 flex-wrap gap-3">` dengan `<h3 className="text-base font-semibold text-foreground leading-none">Judul Tabel</h3>` di kiri dan `<CardToolbar>` yang sama di kanan.
- **Badge di dalam sel tabel**: selalu gunakan ukuran default (`size="md"`, `h-6 text-xs rounded-md`) dengan `appearance="light"`.

### 3.4 Form & Split Sheet (`product-form-sheet.jsx` & `customer-details-sheet.jsx`)
- **Container Sheet (2-kolom)**:
  ```jsx
  <SheetContent className="gap-0 w-[min(1080px,calc(100vw-2.5rem))] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0 [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
    <SheetHeader className="border-b py-3.5 px-5 border-border">
      <SheetTitle className="font-medium">Judul Sheet</SheetTitle>
    </SheetHeader>
  ```
- **Hero / Sub-Header Strip**:
  ```jsx
  <div className="flex justify-between items-center flex-wrap gap-2.5 border-b border-border px-5 py-4">
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5 flex-wrap">
        <span className="lg:text-[22px] font-semibold text-foreground leading-none">
          Judul Entitas
        </span>
        <Badge size="sm" variant="success" appearance="light">Aktif</Badge>
      </div>
      <div className="flex items-center flex-wrap gap-2 text-2sm">
        <span className="font-normal text-muted-foreground">Label:</span>
        <span className="font-medium text-foreground">Nilai</span>
        <BadgeDot className="bg-muted-foreground size-1" />
        ...
      </div>
    </div>
    <div className="flex items-center gap-2.5">
      <Button variant="outline">Batal</Button>
      <Button variant="mono">Simpan Perubahan</Button>
    </div>
  </div>
  ```
- **Internal Card di dalam Sheet**:
  ```jsx
  <Card className="rounded-md">
    <CardHeader className="min-h-[38px] bg-accent/50">
      <CardTitle className="text-2sm">Nama Bagian</CardTitle>
    </CardHeader>
    <CardContent className="pt-4 space-y-3">
      <FormField label="Nama Field" required error={errors.field?.message}>
        <Input placeholder="..." />
      </FormField>
    </CardContent>
  </Card>
  ```
- **Internal Tabs di dalam Sheet** (`customer-details-sheet.jsx` / `settings-sheet.jsx`): gunakan boxed `<TabsList className="inline-flex w-auto grow-0 border border-border/80 bg-muted/80">` (bukan `variant="line"`).
- **Kolom Kanan (`md:w-[320px] lg:w-[340px] py-5 md:ps-5 space-y-5`)**: gunakan `<Card className="rounded-md">` dengan daftar baris key-value `flex items-center justify-between gap-2 text-2sm` dan `<Separator className="my-3" />`.
- **Footer Sheet**: `<SheetFooter className="flex-row border-t not-only-of-type:justify-between items-center p-5 border-border gap-2">`.

### 3.5 Role Grid & Permission Matrix (`card-role.tsx`, `permissions-check.tsx`, `permissions-toggle.tsx`)
- **CardRole**: `<Card className="flex flex-col justify-between gap-5 p-5 lg:p-7.5">`, `HexagonBadge size="size-[44px]"`, judul `text-base font-medium text-mono`, subjudul tunggal `text-sm text-secondary-foreground` (tanpa tumpukan pill `size="xs"`), deskripsi `text-sm text-secondary-foreground`, footer `text-sm text-foreground`.
- **CardAddNew**: kartu dashed `border-2 border-dashed border-orange-200 dark:border-orange-950`, background `/media/images/2600x1200/bg-10.png` (`bg-10-dark.png` untuk dark mode), `HexagonBadge size="size-[60px]"`.
- **PermissionsCheck Table**: `<TableHeader><TableRow className="bg-accent/60">`, `<TableHead className="text-secondary-foreground font-normal h-10">`, `<TableBody className="text-mono font-medium">`, `<TableCell className="py-4.5">`, `<CardFooter className="justify-between py-5 gap-2.5">`.
- **PermissionsToggle Cards**: `grid grid-cols-1 lg:grid-cols-2 gap-4`, item `rounded-xl border border-border p-4 flex items-center justify-between gap-3`, `HexagonBadge size="size-[44px]"`, `<Switch size="sm" />`.

---

## 4. Anti-Pattern yang Dilarang (Checklist Audit)

- ❌ **DILARANG** memakai `<Label>` ukuran `text-sm` (`14px`) untuk field form — selalu pakai `FormField` atau `<Label className="text-xs">` (`12px`).
- ❌ **DILARANG** membuat search bar dengan `<div className="relative"><Search className="absolute..." /><Input className="ps-9" />` — selalu pakai `<InputWrapper>`.
- ❌ **DILARANG** menumpuk 2 baris header (div Tabs di atas `CardHeader`) pada kartu DataGrid — selalu gabungkan dalam 1 baris `<CardHeader className="py-3 flex-wrap gap-3">`.
- ❌ **DILARANG** mengecilkan sel tabel standar menjadi `text-xs` atau `text-2xs` — nilai kolom utama/reguler selalu `text-sm` (`14px`) dan sub-baris sekunder `text-xs` (`12px`).
- ❌ **DILARANG** memakai `Badge size="sm"` atau `size="xs"` untuk status/role utama di dalam sel tabel — gunakan ukuran standar `md` (`appearance="light"`).
- ❌ **DILARANG** membuat 3 kotak metrik mini (`grid-cols-3 border p-2`) di dalam kolom kanan Sheet — gunakan baris ringkasan `flex justify-between text-2sm` + `Separator`.
- ❌ **DILARANG** membuat tab/toggle palsu dengan `<div className="inline-flex rounded-md border p-0.5 bg-accent/40">` — gunakan `<TabsList>` resmi dari `@/components/ui/tabs`.
- ❌ **DILARANG** memakai `variant="primary"` (biru) untuk tombol CTA utama halaman jika referensi memakai `variant="mono"` (hitam/zinc-950).
