# Frontend Code Conventions — DormlyFrontend

Tài liệu quy chuẩn kỹ thuật và phân tầng kiến trúc cho `DormlyFrontend`. Mọi lập trình viên và AI coding agent phải đọc và tuân thủ tài liệu này **trước khi viết dòng code đầu tiên** (song song với các hướng dẫn UI/UX tại `AGENTS.md` và `skills/*.md`).

> **Nguyên tắc gốc — "Mỗi file một trách nhiệm":**
> Type riêng, Service gọi API riêng, Validation schema riêng, Hook riêng, UI Component riêng.
> Component **chỉ render JSX và gọi hook** — không tự gọi `axios`/`fetch`, không tự viết URL `/api/...`, không khai báo custom hook hay DTO dùng chung bên trong file component.

---

## 1. Bảng phân tầng trách nhiệm ("Mỗi file một trách nhiệm")

| Bạn đang viết… | Đặt ở đâu | Quy ước tên file | Trách nhiệm chính |
|---|---|---|---|
| Route & layout Next.js | `src/app/(auth)\|(landing)\|(platform)\|(student)/…` | `page.tsx`, `layout.tsx`, `loading.tsx` | Route mỏng: đọc params, kiểm tra quyền/guard, ghép feature components. Không gọi API trực tiếp, không chứa form/bảng dài. |
| Primitive UI cơ bản (shadcn/Radix) | `src/_components/ui/` | `kebab-case.tsx` (vd. `button.tsx`, `dropdown-menu.tsx`) | Primitive UI tái sử dụng toàn app theo `components.json` (`@/_components/ui`). Chỉ thêm khi ≥ 2 tính năng cần. |
| Component dùng chung hoặc của feature | `src/_components/` hoặc `src/app/.../_components/` | `PascalCase.tsx` (vd. `LanguageSwitcher.tsx`, `RoomFilterBar.tsx`) | Chỉ render JSX và gọi hook. Tuyệt đối không gọi `axios`/`fetch`, không khai báo custom hook hay shared DTO bên trong file. |
| Shared React hook | `src/hooks/` | `useXxx.ts` (vd. `useCurrentRoom.ts`, `useBuildingTree.ts`) | Quản lý state, side-effect và gọi `src/services/*`. Dùng ở ≥ 2 màn hình đặt tại `src/hooks/`; chỉ dùng 1 route đặt trong `hooks/useXxx.ts` cạnh route. |
| API Service theo domain | `src/services/` + barrel `src/services/index.ts` | `<domain>Service.ts` (vd. `buildingService.ts`, `ticketService.ts`) | **1 service file cho 1 tài nguyên backend**. Dùng duy nhất instance `api` / `apiWithFile` từ `src/lib/axios.ts`, có return type tường minh và JSDoc ghi rõ `METHOD /api/...`. |
| Domain DTO & interface dùng chung | `src/types/` | `<domain>.ts` (vd. `api.ts`, `auth.ts`, `models.ts`, `<domain>.types.ts`) | Chứa request/response DTO và type chia sẻ. Bắt buộc dùng `import type` khi import type. |
| Tiện ích cốt lõi (pure utils) | `src/lib/` | `axios.ts`, `utils.ts`, `validation.ts`, `getRedirectPathByRole.ts`, `firebase.ts` | HTTP client cấu hình interceptor, hàm `cn()`, Zod validation builders, helper phân luồng role, hàm thuần không phụ thuộc React. |
| Đa ngôn ngữ (i18n) | `src/i18n/` | `LanguageContext.tsx`, `types.ts`, `dictionaries/vi.ts`, `dictionaries/en.ts` | Quản lý ngôn ngữ `vi`/`en` qua `useLanguage()`. Mọi key mới phải đồng bộ ở **cả** `vi.ts` và `en.ts`. |

### Hỏi nhanh khi phân vân đặt file ở đâu

```text
Là route/layout App Router?      → src/app/(auth)|(landing)|(platform)|(student)/…
Là primitive UI (Button, Input)? → src/_components/ui/<kebab-case>.tsx
Có JSX của tính năng?            → src/_components/<PascalCase>.tsx (hoặc _components/ của feature)
Có gọi React hook (useState…)?   → src/hooks/useXxx.ts (hoặc hooks/useXxx.ts cạnh route)
Có gọi api.* / endpoint /api/…?  → src/services/<domain>Service.ts
Là Zod form schema của entity?   → src/lib/validation.ts (builder) + <entity>Schema.ts cạnh feature/domain
Chỉ là TypeScript type / DTO?    → src/types/
Hàm thuần không phụ thuộc React? → src/lib/
```

---

## 2. Quy định chi tiết theo từng tầng

### 2.1 Services — `src/services/<domain>Service.ts`

- Mỗi tài nguyên backend có **1 service file** tương ứng (vd. `buildingService.ts`, `invoiceService.ts`, `ticketService.ts`) và được re-export tại `src/services/index.ts`.
- Mọi lời gọi HTTP **bắt buộc** dùng `api` (JSON) hoặc `apiWithFile` (multipart/FormData) từ `@/lib/axios`. Không khởi tạo `axios.create()` mới hay gọi `fetch()` trực tiếp ở component/page/hook.
- Mỗi method phải có **kiểu trả về tường minh** (`Promise<...>`) và **JSDoc ghi rõ `METHOD /api/...`**:

```ts
import { api } from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { BuildingNodeRequest, BuildingNodeResponseDto } from "@/types/models";

export const buildingService = {
  /** GET /api/building-nodes — Lấy danh sách phẳng các node tòa nhà/tầng/phòng. */
  async listNodes(): Promise<BuildingNodeResponseDto[]> {
    const { data } = await api.get<ApiResponse<BuildingNodeResponseDto[]>>(
      "/api/building-nodes"
    );
    return data.result;
  },

  /** POST /api/building-nodes — Tạo mới một building node. */
  async createNode(payload: BuildingNodeRequest): Promise<BuildingNodeResponseDto> {
    const { data } = await api.post<ApiResponse<BuildingNodeResponseDto>>(
      "/api/building-nodes",
      payload
    );
    return data.result;
  },
};
```

### 2.2 Hooks — `src/hooks/useXxx.ts`

- Bắt đầu bằng `"use client";`, đặt trong **file riêng** tên `useXxx.ts`.
- Không khai báo custom hook bên trong file component hoặc `page.tsx` / `layout.tsx`.
- Hook gọi hàm từ `@/services/*`, quản lý `data` / `isLoading` / `error`, và không chứa logic thuần có thể tách ra `src/lib/`.

```ts
"use client";

import { useCallback, useEffect, useState } from "react";
import { buildingService } from "@/services/buildingService";
import type { BuildingNodeResponseDto } from "@/types/models";

export function useBuildingNodes() {
  const [nodes, setNodes] = useState<BuildingNodeResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await buildingService.listNodes();
      setNodes(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load building nodes");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { nodes, isLoading, error, refetch };
}
```

### 2.3 Components — `src/_components/` & feature `_components/`

- Tên file `PascalCase.tsx` (ngoại lệ: `src/_components/ui/` dùng `kebab-case.tsx` theo shadcn).
- Ưu tiên **named export** (`export function RoomCard(...)`). `export default` chỉ dùng cho các file đặc thù của Next.js (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`).
- Kiểm tra `src/_components/ui/` trước khi tự tạo Button, Input, Badge, Card, Popover, Tabs, Tooltip…
- Component **chỉ render JSX và gọi hook**:
  - Không import `axios` hay `@/lib/axios` (ESLint chặn **error** ở `src/_components/**` và **warn** ở `src/app/**`).
  - Không khai báo shared DTO hoặc custom hook trong file component. Chỉ giữ `interface XxxProps` hoặc type nội bộ không export.
  - Component vượt quá ~300 dòng hoặc chứa nhiều khối giao diện độc lập → tách thành các sub-component trong cùng thư mục `_components/`.
- Ghép class Tailwind bằng `cn()` từ `@/lib/utils`.

### 2.4 Types — `src/types/`

- Luôn dùng `import type { ... }` khi import interface/type để đảm bảo tree-shaking và tránh circular runtime dependency.
- Khi tách domain mới, ưu tiên tạo file riêng theo domain trong `src/types/` (vd. `src/types/invoice.types.ts`) thay vì phình to `src/types/models.ts`.
- Request DTO kết thúc bằng `Request`, Response DTO kết thúc bằng `Response` hoặc `ResponseDto`.
- Tránh `any` — dùng `unknown` rồi thu hẹp kiểu (`err instanceof Error`, type guard).
- Tham số/biến cố tình không dùng phải có tiền tố `_` (vd. `_event`, `_index`) để phù hợp quy tắc `@typescript-eslint/no-unused-vars`.

### 2.5 Đa ngôn ngữ (i18n) — `src/i18n/`

- **Không hardcode chuỗi hiển thị cho người dùng trong JSX** (bao gồm label, placeholder, tiêu đề modal, nút bấm, empty state và nội dung toast `sonner`).
- Dùng `const { t } = useLanguage();` từ `@/i18n/LanguageContext`.
- Khi thêm key mới: bắt buộc cập nhật **đồng thời** cả `src/i18n/dictionaries/en.ts` và `src/i18n/dictionaries/vi.ts` (`Dictionary` trong `src/i18n/types.ts` suy ra từ `enDictionary`, giúp TypeScript phát hiện ngay key thiếu ở `vi.ts`).

---

## 3. Chuẩn thư viện (Single-Library Policy & Technical Debt)

Mỗi nhóm bài toán chỉ dùng **một thư viện chuẩn duy nhất** để giữ bundle nhẹ, UI nhất quán và dễ bảo trì:

| Nhóm chức năng | Thư viện chuẩn (BẮT BUỘC dùng) | Ghi chú |
|---|---|---|
| UI Primitives & Styling | `shadcn` / `radix-ui` + Tailwind CSS v4 | Component gốc nằm ở `src/_components/ui/` (cấu hình trong `components.json`). |
| Icons | `lucide-react` (kết hợp Radix icons nếu cần) | Thống nhất `strokeWidth` theo `skills/design-system.md`. Không dùng emoji thay icon. |
| Toast / Notifications | `sonner` (`toast.success`, `toast.error`…) | `<Toaster />` đã gắn toàn cục tại `src/app/layout.tsx`. |
| Charts / Data Viz | `recharts` | Dùng cho toàn bộ biểu đồ dashboard/analytics. |
| Forms & Validation | `react-hook-form` + `zod` (v4) + `@hookform/resolvers` | Dùng cùng các field builder tại `src/lib/validation.ts`. |
| Animations & Scroll | `framer-motion`, `gsap`, `lenis` | Không trộn GSAP và Framer Motion trong cùng một cây component (xem `skills/design-system.md`). |
| HTTP Client | `axios` (qua `src/lib/axios.ts`) | Chỉ import trong `src/services/**` và `src/lib/axios.ts`. |

### Thư viện BỊ CẤM cho mọi code mới

Các thư viện trùng chức năng sau **bị cấm tuyệt đối** (đã xác nhận 0 import trong `src/`, đã gỡ khỏi `package.json`, và bị ESLint `no-restricted-imports` chặn mức `error`):

- `antd` → dùng `shadcn` / `radix-ui` (`@/_components/ui/*`)
- `react-router-dom` → dùng Next.js App Router (`next/navigation`, `next/link`)
- `react-toastify` → dùng `sonner`
- `chart.js` → dùng `recharts`
- `@phosphor-icons/react` → dùng `lucide-react`

---

## 4. Form & Validation Guardrails (EIPFE Pattern)

Áp dụng mô hình **1 entity = 1 Zod schema factory `createXxxSchema(t)`** xây dựng từ các primitive builder trong `src/lib/validation.ts`:

### Các builder chuẩn trong `src/lib/validation.ts`

Tất cả text builder tự động `.trim()` khoảng trắng thừa và giới hạn `.max(255)` mặc định (có thể override khi nghiệp vụ yêu cầu):

- `requiredText(t, options?)` — chuỗi bắt buộc, `.trim()`, mặc định `.max(255)`.
- `optionalText(t, options?)` — chuỗi tùy chọn (`""` hoặc `undefined`), `.trim()`, mặc định `.max(255)`.
- `positiveDecimal(t, options?)` — số thực hữu hạn `> 0` (giá phòng, số tiền hóa đơn, diện tích).
- `nonNegativeDecimal(t, options?)` — số thực hữu hạn `>= 0` (chỉ số điện/nước, phụ phí, giảm giá).
- `integerCount(t, options?)` — số nguyên (mặc định `>= 0`, vd. sức chứa phòng, số tầng, số giường).
- `personName(t, options?)` — họ và tên hỗ trợ tiếng Việt có dấu, chặn số và ký tự đặc biệt.
- `email(t, options?)` — email chuẩn RFC (Zod v4 `z.email()`), `.trim()`, `.max(255)`.
- `phone(t, options?)` — số điện thoại Việt Nam (`0xxxxxxxxx` / `+84xxxxxxxxx`) hoặc chuẩn E.164 quốc tế.

### Ví dụ chuẩn: Schema Factory + React Hook Form + `zodResolver`

```ts
// src/app/(platform)/platform/operations/rooms/_components/roomSchema.ts
import { z } from "zod";
import {
  integerCount,
  optionalText,
  positiveDecimal,
  requiredText,
  type ValidationTranslator,
} from "@/lib/validation";

export function createRoomSchema(t: ValidationTranslator) {
  return z.object({
    roomCode: requiredText(t, { max: 32 }),
    buildingName: requiredText(t, { max: 120 }),
    capacity: integerCount(t, { min: 1, max: 16 }),
    monthlyPrice: positiveDecimal(t, { max: 100_000_000 }),
    note: optionalText(t, { max: 500 }),
  });
}

export type CreateRoomFormValues = z.infer<ReturnType<typeof createRoomSchema>>;
```

```tsx
// Trong component form ("use client")
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLanguage } from "@/i18n/LanguageContext";
import { createRoomSchema, type CreateRoomFormValues } from "./roomSchema";

export function CreateRoomForm({
  onSubmit,
}: {
  onSubmit: (values: CreateRoomFormValues) => Promise<void>;
}) {
  const { t } = useLanguage();
  const schema = useMemo(() => createRoomSchema(t), [t]);

  const form = useForm<CreateRoomFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      roomCode: "",
      buildingName: "",
      capacity: 4,
      monthlyPrice: 1_500_000,
      note: "",
    },
  });

  // Render inputs với register("monthlyPrice", { valueAsNumber: true }) cho trường số...
  return <form onSubmit={form.handleSubmit(onSubmit)}>{/* ... */}</form>;
}
```

---

## 5. Quy ước đặt tên & thứ tự Import

### Đặt tên

| Đối tượng | Quy ước | Ví dụ |
|---|---|---|
| Component & file component | `PascalCase.tsx` | `RoomStatusBadge.tsx` |
| UI primitive (`src/_components/ui/`) | `kebab-case.tsx` | `dropdown-menu.tsx` |
| Custom hook | `useXxx.ts` | `useCurrentRoom.ts` |
| Service | `<domain>Service.ts` | `roomAssignmentService.ts` |
| Utility / lib | `camelCase.ts` hoặc `kebab-case.ts` | `validation.ts`, `getRedirectPathByRole.ts` |
| Schema factory | `create<Entity>Schema` | `createRoomSchema` |
| Hằng số cấp module | `UPPER_SNAKE_CASE` | `DEFAULT_MAX_TEXT_LENGTH` |
| Biến/tham số không dùng | tiền tố `_` | `_event`, `_keyPath` |

### Thứ tự Import khuyến nghị

1. `react`, `next/*`
2. Thư viện bên ngoài (`lucide-react`, `framer-motion`, `react-hook-form`, `zod`, `sonner`…)
3. `@/_components/ui/*` và `@/_components/*`
4. `@/hooks/*`, `@/services/*`, `@/lib/*`, `@/i18n/*`
5. `import type { ... }` từ `@/types/*`
6. Import tương đối cùng thư mục (`./...`)

---

## 6. Nợ kỹ thuật hiện hữu (Legacy Technical Debt)

Một phần code cũ trong repository chưa tuân thủ đầy đủ quy chuẩn mới — đây là **nợ kỹ thuật cần dọn dần, KHÔNG phải mẫu để sao chép**:

- Một số route trong `src/app/(auth)/` và `src/app/(student)/` vẫn còn gọi `axios` / `@/lib/axios` trực tiếp trong hook, context hoặc service cục bộ (hiện đang được ESLint đánh dấu `warn` để không làm gãy build). Khi chỉnh sửa các vùng này, hãy gom dần lời gọi API về `src/services/<domain>Service.ts`.
- Một số file cũ vẫn còn `any` hoặc cảnh báo React Compiler (`react-hooks/set-state-in-effect`, `react-hooks/purity`) đang ở mức `warn` trong `eslint.config.mjs`. Code mới không được thêm `any` hay vi phạm mới.
- `src/types/models.ts` hiện gom nhiều domain vào chung một file lớn. Khi mở rộng domain mới, hãy tách sang file riêng trong `src/types/`.

---

## 7. Checklist trước khi Push / Mở PR

Chạy đầy đủ 3 lệnh sau và đảm bảo **0 error**:

```bash
npm run typecheck   # Kiểm tra kiểu TypeScript (tsc --noEmit)
npm run lint        # Kiểm tra ESLint & các guardrail kiến trúc
npm run build       # Kiểm tra build production Next.js
```

### Checklist tự review

- [ ] Không import `axios` hay `@/lib/axios` trong `src/_components/**` hoặc `src/app/**` (trừ khi chỉ đọc/di chuyển code cũ về `src/services/**`).
- [ ] Không import thư viện bị cấm (`antd`, `react-router-dom`, `react-toastify`, `chart.js`, `@phosphor-icons/react`).
- [ ] Mọi method trong `src/services/*` có kiểu trả về tường minh và JSDoc ghi `METHOD /api/...`.
- [ ] Không khai báo custom hook hoặc DTO dùng chung bên trong file component/page.
- [ ] Mọi form mới dùng `react-hook-form` + `zodResolver(createXxxSchema(t))` xây từ `src/lib/validation.ts`.
- [ ] Không hardcode chữ hiển thị trong JSX; key mới có đủ ở cả `src/i18n/dictionaries/vi.ts` và `en.ts`.
- [ ] Luôn dùng `import type` cho các import chỉ dùng kiểu.
- [ ] Tuân thủ đầy đủ hướng dẫn UI/UX, typography, motion tại `AGENTS.md` và `skills/*.md`.
