# Form 設計指南 (Form Design Guideline)

**目錄**

- [1. 概述 (Overview)](#1-概述-overview)
- [2. 表單結構 (Form Structure)](#2-表單結構-form-structure)
  - [2.1 基本模板結構](#21-基本模板結構)
  - [2.2 容器元件屬性](#22-容器元件屬性)
- [3. 表單開發流程 (Development Workflow)](#3-表單開發流程-development-workflow)
  - [步驟 1: 定義表單欄位](#步驟-1-定義表單欄位)
  - [步驟 2: 定義 `initForm()` 函式](#步驟-2-定義-initform-函式)
  - [步驟 3: 綁定表單元件](#步驟-3-綁定表單元件)
  - [步驟 4: 實作表單提交](#步驟-4-實作表單提交)
- [4. 錯誤處理 (Error Handling)](#4-錯誤處理-error-handling)
  - [4.1 FormErrors 概述](#41-formerrors-概述)
  - [4.2 初始化 FormErrors](#42-初始化-formerrors)
  - [4.3 FormErrors 方法](#43-formerrors-方法)
  - [4.4 完整使用範例](#44-完整使用範例)
  - [4.5 錯誤處理流程](#45-錯誤處理流程)
  - [4.6 注意事項](#46-注意事項)
- [5. 使用 Composable 管理共用表單邏輯](#5-使用-composable-管理共用表單邏輯)
  - [5.1 何時使用 Composable？](#51-何時使用-composable)
  - [5.2 Composable 命名與位置](#52-composable-命名與位置)
  - [5.3 Composable 結構](#53-composable-結構)
  - [5.4 在表單容器中使用](#54-在表單容器中使用)
  - [5.5 優點](#55-優點)
  - [5.6 進階用法：多層級表單](#56-進階用法多層級表單)
- [6. 表單區塊組織 (Form Sections)](#6-表單區塊組織-form-sections)
  - [6.1 使用區塊元件](#61-使用區塊元件)
  - [6.2 區塊元件 Props](#62-區塊元件-props)
- [7. 按鈕與操作 (Actions)](#7-按鈕與操作-actions)
  - [7.1 Footer 按鈕配置](#71-footer-按鈕配置)
  - [7.2 多按鈕佈局](#72-多按鈕佈局)
- [8. 狀態管理 (State Management)](#8-狀態管理-state-management)
  - [8.1 資料狀態](#81-資料狀態)
  - [8.2 條件渲染](#82-條件渲染)
- [9. 常見問題 (FAQ)](#9-常見問題-faq)
  - [Q1: 為什麼不在定義 `form` 時直接賦值？](#q1-為什麼不在定義-form-時直接賦值)
  - [Q2: 何時使用 `emit('data-updated')` vs `initForm()`？](#q2-何時使用-emitdata-updated-vs-initform)
  - [Q3: 如何處理檔案上傳？](#q3-如何處理檔案上傳)
  - [Q4: Resource 與 Form 的差異是什麼？](#q4-resource-與-form-的差異是什麼)
- [10. 檢查清單 (Checklist)](#10-檢查清單-checklist)
- [11. 參考範例](#11-參考範例)
  - [簡單表單](#簡單表單)
  - [複雜表單](#複雜表單)
- [12. 相關文件](#12-相關文件)
- [附錄 A: 進階模式 (Advanced Patterns)](#附錄-a-進階模式-advanced-patterns)
  - [A.1 多步驟表單提交](#a1-多步驟表單提交)
  - [A.2 條件式 API 呼叫](#a2-條件式-api-呼叫)
  - [A.3 動態 API 選擇](#a3-動態-api-選擇)

## 1. 概述 (Overview)

本文件定義了專案中所有表單容器 (form-container) 的設計規範與最佳實踐。所有表單開發都應遵循此指南，以確保程式碼的一致性、可維護性和使用者體驗。

**核心原則：**

- 表單以 Model 為核心（例如：`ObjReport`、`ObjHouse`、`Store`）
- 使用統一的容器元件 (`v-form-container`)
- 遵循標準的表單生命週期
- 實作完整的錯誤處理機制

---

## 2. 表單結構 (Form Structure)

### 2.1 基本模板結構

```vue
<template lang="pug">
v-form-container(
  :style-type="formVariant"
  :footer-sticky="true"
  :loading="data.isLoading"
)
  template(#header)
    // 表單標題與說明

  template(#body)
    // 表單欄位

  template(#footer)
    // 操作按鈕
</template>
```

### 2.2 容器元件屬性

**`v-form-container` 支援的屬性：**

- `style-type`: 樣式類型（例如：`"member-content-v3"`, `"member-modal-v1"`）
- `footer-sticky`: 是否固定底部按鈕（boolean）
- `loading`: 載入狀態（boolean）

**優點：**

- 格式一致，未來修改樣式容易統一調整
- 內建 loading 狀態支援
- 響應式設計

---

## 3. 表單開發流程 (Development Workflow)

### 步驟 1: 定義表單欄位

使用 `reactive` 定義表單資料結構，**初始值設為 `null` 或空字串**。

```typescript
const form = reactive({
  name: '',
  company_name: '',
  brand_name: '',
  branch_type: '',
  tax_number: '',
  license_no: '',
  obj_staging_share: '',
  obj_house_share: '',
  obj_report_share: '',
  approval_permissions: ''
})
```

> **參考範例：** [m-info-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/m-component/store/form-container/m-info-form-container.vue#L161-L172)

---

### 步驟 2: 定義 `initForm()` 函式

在 `onMounted` 生命週期中初始化表單資料。

```typescript
onMounted(async () => {
  await initForm()
  data.isDataInited = true
})

function initForm() {
  form.name = props.store.name || ''
  form.company_name = props.store.company_name || ''
  form.brand_name = props.store.brand_name || ''
  form.branch_type = props.store.branch_type || ''
  // ... 其他欄位
}
```

> **參考範例：** [m-info-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/m-component/store/form-container/m-info-form-container.vue#L175-L194)

---

### 步驟 3: 綁定表單元件

#### 3.1 推薦：使用 M-Component Form-Input

**優先使用 `m-xxxx-input` 元件**，將複雜邏輯封裝起來，保持表單容器的簡潔。

```pug
v-field(
  label="社區名稱"
  required
)
  m-community-input(
    v-model:community="form.community"
    v-model:no-community="form.no_community"
    :city-id="form.address_city_id"
    :district-id="form.address_district_id"
    :error-message="formErrors.get('community')"
    @update:community="formErrors.clear('community')"
    @update:no-community="formErrors.clear('community')"
  )
```

> **參考範例：** [m-basic-info-form-section.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/m-component/obj-report/section/m-basic-info-form-section.vue#L104-L116)

**為什麼使用 M-Component Form-Input？**

1. **封裝複雜邏輯**

   - 輸入元件可能包含 API 呼叫、自動完成、驗證等複雜邏輯
   - 例如 `m-community-input` 內部整合了：
     - 社區下拉選單（需要呼叫 API 查詢）
     - "無社區" 核取方塊
     - 條件式禁用邏輯
   - 但使用時只需一行簡單的 `v-model` 綁定

2. **可重複使用**

   - 同一個 Model 的不同表單都可以共用相同的 input 元件
   - 確保所有地方的行為一致

3. **易於維護**

   - 邏輯集中在一個元件中，修改時只需改一處
   - 降低重複程式碼

4. **便於測試**
   - 可以針對每個 input 元件獨立撰寫單元測試
   - 提高測試覆蓋率

> **詳細說明請參考：** [M Component Guideline - form-input](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/docs/m_component_guideline.md#64-form-input)

**M-Component Input 範例：**

```vue
<!-- m-community-input.vue -->
<template lang="pug">
.m-community-input
  m-community-dropdown-input(
    :model-value="community"
    @update:modelValue="$emit('update:community', $event)"
    :query="{ city_id: cityId, district_id: districtId }"
    placeholder="請輸入房屋所在社區名稱"
    :error-message="errorMessage"
    :disabled="noCommunity"
  )
  v-checkbox(
    :model-value="noCommunity"
    @update:modelValue="$emit('update:noCommunity', $event)"
    :check-value="1"
    label="無社區"
  )
</template>
```

> **完整範例：** [m-community-input.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/m-component/obj-report/form-input/m-community-input.vue)

---

#### 3.2 簡單欄位：直接使用 v-input

對於簡單的文字輸入，可以直接使用 `v-input`：

```pug
v-field(
  :label="Store.attributeLocaleText('name')"
  labelWidth="6rem"
  labelAlign="left"
)
  v-input(
    v-model="form.name"
    size="is-normal"
    :placeholder="Store.messageLocaleText('please_fill_name')"
    :error-message="formErrors.get('name')"
    @update:modelValue="formErrors.clear('name')"
  )
```

**關鍵要點：**

- 使用 `v-field` 包裹輸入元件，提供標籤與佈局
- 綁定 `error-message` 顯示驗證錯誤
- 監聽 `@update:modelValue` 清除錯誤訊息

> **參考範例：** [m-info-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/m-component/store/form-container/m-info-form-container.vue#L11-L22)

**何時建立 M-Component Input？**

| 情況               | 建議                |
| ------------------ | ------------------- |
| 簡單文字輸入       | 直接使用 `v-input`  |
| 需要呼叫 API       | 建立 `m-xxxx-input` |
| 包含複雜驗證邏輯   | 建立 `m-xxxx-input` |
| 多個表單都會用到   | 建立 `m-xxxx-input` |
| 包含多個子元件組合 | 建立 `m-xxxx-input` |

---

### 步驟 4: 實作表單提交

```typescript
async function submitForm() {
  data.isLoading = true

  try {
    const response = await updateResource({
      id: props.store.id,
      form,
      formErrors
    })

    useVToast({
      title: '儲存成功',
      type: 'success'
    })

    emit('data-updated')
  } finally {
    data.isLoading = false
  }
}
```

**標準流程：**

1. 設定 `isLoading = true`
2. 呼叫 API（傳入 `form` 和 `formErrors`）
3. 顯示成功訊息
4. 觸發事件或重新初始化表單
5. 確保 `finally` 中重置 `isLoading`

> **參考範例：** [m-info-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/m-component/store/form-container/m-info-form-container.vue#L198-L211)

---

## 4. 錯誤處理 (Error Handling)

### 4.1 FormErrors 概述

`FormErrors` 是用來管理後台 API 回傳的驗證錯誤的工具類別。當表單提交失敗時（HTTP 422），後端會回傳欄位驗證錯誤，`FormErrors` 負責儲存、取得和清除這些錯誤訊息。

### 4.2 初始化 FormErrors

```typescript
import FormErrors from '~/composables/form-errors'

const formErrors = reactive(new FormErrors())
```

### 4.3 FormErrors 方法

#### 4.3.1 `save(errors)` - 儲存錯誤

當 API 回傳 422 錯誤時，使用 `save` 方法儲存驗證錯誤。

```typescript
import { formErorHandler } from '~/composables/error-handler'

async function submitForm() {
  try {
    await updateResource({
      id: props.resource.id,
      form,
      formErrors // 傳入 formErrors
    })
  } catch (errors) {
    // 自動處理錯誤並儲存到 formErrors
    formErorHandler(errors, formErrors)
  }
}
```

**後端錯誤格式範例（用於 Mock 測試）：**

```javascript
// HTTP 422 Response
{
  "data": {
    "type": "validation_error",
    "validation_errors": {
      "name": ["名稱不能為空"],
      "email": ["Email 格式不正確", "Email 已被使用"],
      "address_city_id": ["請選擇城市"],
      "total_floor": ["總樓層必須大於 0"]
    }
  }
}
```

**Mock 測試範例：**

```typescript
// 模擬 422 錯誤回應
const mockError = {
  response: {
    status: 422,
    data: {
      data: {
        type: 'validation_error',
        validation_errors: {
          name: ['名稱不能為空'],
          email: ['Email 格式不正確']
        }
      }
    }
  }
}

// 儲存錯誤
formErrors.save(mockError)
```

#### 4.3.2 `get(columnName)` - 取得錯誤訊息

取得特定欄位的錯誤訊息，多個錯誤會用逗號連接。

```typescript
formErrors.get('name') // 回傳："名稱不能為空"
formErrors.get('email') // 回傳："Email 格式不正確,Email 已被使用"
formErrors.get('phone') // 回傳："" (無錯誤時)
```

**在模板中使用：**

```pug
v-input(
  v-model="form.name"
  :error-message="formErrors.get('name')"
)
```

#### 4.3.3 `clear(columnName)` - 清除錯誤

清除特定欄位的錯誤訊息，通常在使用者輸入時呼叫。

```typescript
// 清除單一欄位錯誤
formErrors.clear('name')

// 清除所有錯誤
formErrors.clear()
```

**在模板中使用：**

```pug
v-input(
  v-model="form.name"
  :error-message="formErrors.get('name')"
  @update:modelValue="formErrors.clear('name')"
)
```

#### 4.3.4 `all()` - 取得所有錯誤

取得所有欄位的錯誤物件。

```typescript
const allErrors = formErrors.all()
// 回傳：
// {
//   name: ["名稱不能為空"],
//   email: ["Email 格式不正確", "Email 已被使用"]
// }
```

### 4.4 完整使用範例

```vue
<template lang="pug">
v-form-container(
  :loading="data.isLoading"
)
  template(#body)
    v-field(label="名稱" required)
      v-input(
        v-model="form.name"
        :error-message="formErrors.get('name')"
        @update:modelValue="formErrors.clear('name')"
      )

    v-field(label="Email" required)
      v-input(
        v-model="form.email"
        type="email"
        :error-message="formErrors.get('email')"
        @update:modelValue="formErrors.clear('email')"
      )

  template(#footer)
    v-button(@click="submitForm") 提交
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import FormErrors from '~/composables/form-errors'
import { formErorHandler } from '~/composables/error-handler'
import { updateResource } from '~/service/frontend_api/store/store'

const form = reactive({
  name: '',
  email: ''
})

const formErrors = reactive(new FormErrors())
const data = reactive({ isLoading: false })

async function submitForm() {
  data.isLoading = true

  try {
    await updateResource({
      id: props.store.id,
      form,
      formErrors
    })

    useVToast({
      title: '儲存成功',
      type: 'success'
    })
  } catch (errors) {
    // 自動處理錯誤：顯示 toast 並儲存到 formErrors
    formErorHandler(errors, formErrors)
  } finally {
    data.isLoading = false
  }
}
</script>
```

### 4.5 錯誤處理流程

```mermaid
sequenceDiagram
    participant User as 使用者
    participant Form as 表單元件
    participant API as 後端 API
    participant FormErrors as FormErrors

    User->>Form: 填寫表單並提交
    Form->>API: 送出表單資料

    alt 驗證成功 (200)
        API-->>Form: 回傳成功
        Form->>User: 顯示成功訊息
    else 驗證失敗 (422)
        API-->>Form: 回傳驗證錯誤
        Form->>FormErrors: save(errors)
        FormErrors-->>Form: 儲存錯誤
        Form->>User: 顯示錯誤訊息
        User->>Form: 修改欄位
        Form->>FormErrors: clear('field')
        FormErrors-->>Form: 清除該欄位錯誤
    end
```

### 4.6 注意事項

1. **自動清除錯誤**

   - 使用者輸入時應該清除該欄位的錯誤
   - 使用 `@update:modelValue="formErrors.clear('field')"`

2. **錯誤訊息格式**

   - 後端回傳的錯誤是陣列格式
   - `get()` 方法會自動用逗號連接多個錯誤

3. **使用 formErorHandler**

   - 建議使用 `formErorHandler` 統一處理錯誤
   - 會自動顯示 toast 訊息並儲存錯誤

4. **Mock 測試**
   - 使用上述的錯誤格式範例進行 mock 測試
   - 確保前端能正確處理各種驗證錯誤情境

---

## 5. 使用 Composable 管理共用表單邏輯

### 5.1 何時使用 Composable？

當表單符合以下情況時，建議使用 composable 管理：

| 情況                | 說明                                            |
| ------------------- | ----------------------------------------------- |
| **欄位數量多**      | 表單欄位超過 20 個                              |
| **多個表單共用**    | 同一個 Model 有多個表單需要共用相同的欄位定義   |
| **避免 Model 肥大** | 不希望在 Model 中定義大量的表單欄位和初始化邏輯 |

### 5.2 Composable 命名與位置

**檔案位置：**

```
composables/[model-name]/use-[model-name]-form.ts
```

**命名規則：**

- 必須以 Model 名稱作為 namespace（目錄名稱）
- 檔案名稱使用 `use-[model-name]-form.ts`
- 遵循 Vue 3 composable 命名慣例（`use-` 前綴）

**範例：**

```
composables/
├── obj-report/
│   └── use-obj-report-form.ts
├── obj-house/
│   └── use-obj-house-form.ts
└── store/
    └── use-store-form.ts
```

### 5.3 Composable 結構

**基本結構：**

```typescript
// composables/obj-report/use-obj-report-form.ts
import { reactive } from 'vue'
import type ObjReport from '~/model/obj-report'

/**
 * 建立基本表單狀態
 */
export function useBasicForm() {
  const form = reactive({
    usage: '',
    house_type: '',
    address_city_id: null,
    address_district_id: null,
    address_road: '',
    address_no: '',
    total_floor: null,
    community: '',
    no_community: null,
    layout_room: null,
    layout_hall: null,
    layout_toilet: null,
    cover_photo: null,
    building_ping_area: null,
    main_building_ping_area: null
    // ... 其他基本欄位
  })

  /**
   * 初始化表單資料
   * 可傳入 resource 進行初始化，或不傳入參數進行重置
   */
  function initForm(resource?: ObjReport) {
    form.usage = resource?.usage || ''
    form.house_type = resource?.house_type || ''
    form.address_city_id = resource?.address_city_id || null
    form.address_district_id = resource?.address_district_id || null
    form.address_road = resource?.address_road || ''
    form.address_no = resource?.address_no || ''
    form.total_floor = resource?.total_floor || null
    form.community = resource?.community || ''
    form.no_community = resource?.no_community || null
    form.layout_room = resource?.layout_room || null
    form.layout_hall = resource?.layout_hall || null
    form.layout_toilet = resource?.layout_toilet || null
    form.cover_photo = resource?.cover_photo || null
    form.building_ping_area = resource?.building_ping_area || null
    form.main_building_ping_area = resource?.main_building_ping_area || null
    // ... 其他基本欄位
  }

  return {
    form,
    initForm
  }
}
```

**為什麼明確展開欄位？**

1. **減少重複程式碼**

   - 原本需要寫三次：`form` 定義、`initForm`、`resetForm`
   - 現在只需要寫兩次：`form` 定義、`initForm`
   - 使用 optional parameter 合併兩個函式

2. **使用更簡單**

   ```typescript
   // 初始化表單
   initForm(props.resource)

   // 重置表單
   initForm() // 不傳入參數即可
   ```

3. **易於設定預設值**
   ```typescript
   function initForm(resource?: ObjReport) {
     form.usage = resource?.usage || 'residential' // 預設值
     form.show_area_unit = resource?.show_area_unit || 'ping' // 預設值
   }
   ```

---

### 5.4 在表單容器中使用

```vue
<script setup lang="ts">
import { onMounted } from 'vue'
import { useBasicForm } from '~/composables/obj-report/use-obj-report-form'
import FormErrors from '~/composables/form-errors'
import type ObjReport from '~/model/obj-report'

const props = defineProps<{
  resource: ObjReport
}>()

// 使用 composable 建立表單狀態
const { form, initForm } = useBasicForm()
const formErrors = reactive(new FormErrors())

const data = reactive({
  isDataInited: false,
  isLoading: false
})

onMounted(async () => {
  initForm(props.resource)
  data.isDataInited = true
})

async function submitForm() {
  data.isLoading = true

  try {
    await updateResource({
      id: props.resource.id,
      form,
      formErrors
    })

    useVToast({
      title: '儲存成功',
      type: 'success'
    })

    // 重新初始化，同步後端狀態
    initForm(props.resource)
  } finally {
    data.isLoading = false
  }
}
</script>
```

### 5.5 優點

使用 composable 管理表單狀態的優點：

1. **避免 Model 肥大**

   - 表單欄位定義不再放在 Model 中
   - Model 保持精簡，只負責資料結構和業務邏輯

2. **集中管理**

   - 所有表單相關邏輯集中在一個檔案
   - 易於維護和修改

3. **可重複使用**

   - 多個表單容器可以共用相同的 composable
   - 確保不同表單的欄位定義一致

4. **靈活組合**

   - 可以根據需求組合不同的欄位群組
   - 支援動態表單場景

5. **類型安全**
   - TypeScript 提供完整的類型檢查
   - 減少執行時錯誤

### 5.6 進階用法：多層級表單

對於更複雜的表單，可以建立多個 composable 函式：

```typescript
// composables/obj-report/use-obj-report-form.ts

/**
 * 建立基本表單狀態
 */
export function useBasicForm() {
  // ... 基本表單欄位
}

/**
 * 建立完整表單狀態（包含基本表單 + 詳細資訊）
 */
export function useFullForm() {
  const { form: basicForm, initForm: initBasicForm } = useBasicForm()

  const fullFormFields = reactive({
    environments_title: '',
    environments: null,
    agent_info_name: '',
    agent_info_contact_phone: ''
    // ... 其他完整表單欄位
  })

  // 合併基本表單和完整表單欄位
  const form = reactive({
    ...basicForm,
    ...fullFormFields
  })

  function initForm(resource?: ObjReport) {
    // 先初始化基本欄位
    initBasicForm(resource)

    // 再初始化完整表單欄位
    fullFormFields.environments_title = resource?.environments_title || ''
    fullFormFields.environments = resource?.environments || null
    // ...
  }

  return { form, initForm }
}
```

使用時：

```typescript
// 基本表單
const { form, initForm } = useBasicForm()

// 完整表單
const { form, initForm } = useFullForm()
```

---

## 6. 表單區塊組織 (Form Sections)

---

### 6.1 使用區塊元件

對於複雜表單，建議拆分為多個區塊元件：

```pug
.form-section-wrapper
  .form-section
    basic-info-section#list-item-1(
      :obj-house="objHouse"
      :form="form"
      :form-errors="formErrors"
      has-collapse
    )
    price-section#list-item-2(
      :obj-house="objHouse"
      :form="form"
      :form-errors="formErrors"
      has-collapse
    )
    environment-section#list-item-3(
      :obj-house="objHouse"
      :form="form"
      :form-errors="formErrors"
      has-collapse
    )
```

**優點：**

- 程式碼模組化，易於維護
- 可重複使用區塊元件
- 支援摺疊功能 (`has-collapse`)

> **參考範例：** [full-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/pages/shared/houses/show-container/full-form-container.vue#L17-L63)

### 6.2 區塊元件 Props

每個區塊元件應接收：

- `:obj-house` 或相關 model
- `:form` - 表單資料
- `:form-errors` - 錯誤物件
- 其他特定功能的 props

---

## 7. 按鈕與操作 (Actions)

### 7.1 Footer 按鈕配置

```pug
template(#footer)
  div.w-full.flex.justify-center
    v-button(
      type="orange-border"
      size="is-normal"
      rounded
      @click="submitForm"
    ) {{ $t('zh-TW.action.confirm') }}
```

### 7.2 多按鈕佈局

```pug
template(#footer)
  form-footer
    template(#left)
      v-button(
        type="orange-border"
        size="is-large"
        rounded
        :href="objHouseIndexPath"
      )
        v-icon(icon-key="list")
        span {{ $t('zh-TW.action.back_to_list_page') }}

    template(#right)
      v-button(
        type="grey-outline"
        size="is-large"
        rounded
        @click="saveAndVisitPreviewPage"
      ) {{ $t('zh-TW.action.ad_preview') }}

      v-button(
        type="orange"
        size="is-large"
        rounded
        @click="submitForm"
      ) {{ $t('zh-TW.action.save_and_next') }}
```

> **參考範例：** [full-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/pages/shared/houses/show-container/full-form-container.vue#L65-L102)

---

## 8. 狀態管理 (State Management)

### 8.1 資料狀態

```typescript
const data = reactive({
  isDataInited: false,
  isLoading: false
})
```

**用途：**

- `isDataInited`: 控制表單是否已初始化完成
- `isLoading`: 控制提交時的載入狀態

### 8.2 條件渲染

```pug
v-form-container(
  v-if="data.isDataInited"
  :loading="data.isLoading"
)
```

---

## 9. 常見問題 (FAQ)

### Q1: 為什麼不在定義 `form` 時直接賦值？

**A:** 雖然技術上可行，但會導致以下問題：

**問題情境：**

```typescript
// ❌ 不推薦
const form = reactive({
  name: props.store.name, // 直接賦值
  image: props.store.image
})
```

**問題：**

1. 儲存成功後，後端回傳的資料可能與前端不同
2. 例如：上傳時 `image: { file: FileObject }`，儲存後變成 `image: { url: 'xxx' }`
3. 如果不重新 `initForm()`，會導致資料不一致或重複上傳

**正確做法：**

```typescript
// ✅ 推薦
const form = reactive({
  name: '',
  image: null
})

function initForm() {
  form.name = props.store.name || ''
  form.image = props.store.image || null
}

async function submitForm() {
  // ...
  await updateResource({ form, formErrors })

  // 重新初始化，確保與後端狀態一致
  await initForm()
}
```

---

### Q2: 何時使用 `emit('data-updated')` vs `initForm()`？

**A:**

- **`emit('data-updated')`**: 當父元件需要知道資料已更新（例如關閉 modal、重新載入列表）
- **`initForm()`**: 當表單需要保持開啟，並同步後端最新狀態

可以兩者同時使用：

```typescript
async function submitForm() {
  await updateResource({ form, formErrors })

  await initForm() // 同步後端狀態
  emit('data-updated') // 通知父元件
}
```

---

### Q3: 如何處理檔案上傳？

**A:** 使用 `isFormData: true` 選項：

```typescript
await updateResource({
  id: props.objHouse.id,
  form,
  formErrors,
  options: {
    isFormData: true // 啟用 multipart/form-data
  }
})
```

---

### Q4: Resource 與 Form 的差異是什麼？

**A:**

- **Resource (後台資料)**：
  - 代表後端資料庫中的原始資料
  - **不能直接修改**（Immutable）
  - 僅作為參考來源

- **Form (表單資料)**：
  - 從 Resource 複製而來的資料副本
  - 用於前端編輯與操作
  - 格式需符合前端邏輯（例如 `null` 轉換為空字串）

**為什麼需要這樣設計？**

為了確保資料流向的單一性與可預測性，我們不直接修改 Resource，而是將資料複製到 Form 上進行編輯。這樣可以確保：

1. 原始資料不被污染
2. 取消編輯時可以輕鬆還原
3. 前端資料格式轉換不會影響原始物件

**結論：Resource 是參考資料，「不能被直接修改」。**

---

## 10. 檢查清單 (Checklist)

在開發表單時，請確認以下項目：

- [ ] 使用 `v-form-container` 作為容器
- [ ] 使用 `reactive` 定義 `form`，初始值為 `null` 或空字串
- [ ] 實作 `initForm()` 函式並在 `onMounted` 中呼叫
- [ ] 所有輸入元件使用 `v-model` 綁定
- [ ] 整合 `FormErrors` 處理驗證錯誤
- [ ] 實作 `submitForm()` 並正確處理 `isLoading` 狀態
- [ ] 在 `@update:modelValue` 中清除對應欄位的錯誤
- [ ] 使用 `useVToast` 顯示成功/失敗訊息
- [ ] 適當使用 `emit` 通知父元件
- [ ] 複雜表單拆分為多個區塊元件

---

## 11. 參考範例

### 簡單表單

- [m-info-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/m-component/store/form-container/m-info-form-container.vue) - Store 資訊編輯表單

### 複雜表單

- [full-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/pages/shared/houses/show-container/full-form-container.vue) - ObjHouse 完整表單，包含多步驟提交與區塊組織

---

## 12. 相關文件

- [M Component Guideline](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/docs/m_component_guideline.md) - M-Component 設計規範
- `v-form-container` 元件文件
- `v-field` 元件文件
- `FormErrors` API 文件
- API Service 開發指南

---

## 附錄 A: 進階模式 (Advanced Patterns)

> **注意：** 本章節的模式目前尚未標準化，僅供參考。實際使用時請根據專案需求調整。

### A.1 多步驟表單提交

某些複雜表單可能需要分多個步驟提交：

```typescript
async function submitForm() {
  data.isLoading = true

  try {
    // 步驟 1: 建立或儲存草稿
    await createOrSaveDraftForm()

    // 步驟 2: 儲存基本資料
    await saveBasicForm()

    useVToast({
      title: '儲存成功',
      type: 'success'
    })

    emit('form-submitted')
  } finally {
    data.isLoading = false
  }
}
```

> **參考範例：** [full-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/pages/shared/houses/show-container/full-form-container.vue#L236-L253)

### A.2 條件式 API 呼叫

根據資料狀態選擇不同的 API：

```typescript
const createOrSaveDraftForm = async () => {
  if (props.objHouse.isNewRecord()) {
    const response = await createResource.value({
      form,
      formErrors,
      options: { isFormData: true }
    })

    const newObjHouse = houseStore.find(response.data.data.id)
    emit('update:objHouse', newObjHouse)
    setUrlToShowShowPage(newObjHouse)
  } else {
    await updateDraftForm.value({
      id: props.objHouse.id,
      form,
      formErrors,
      options: { isFormData: true }
    })
  }
}
```

> **參考範例：** [full-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/pages/shared/houses/show-container/full-form-container.vue#L294-L318)

### A.3 動態 API 選擇

使用 `computed` 根據 `editor` 類型選擇對應的 API：

```typescript
const updateResource = computed(() => {
  if (props.editor instanceof Member) {
    return memberUpdateBasicForm
  } else if (props.editor instanceof Store) {
    return storeUpdateBasicForm
  } else {
    throw new Error('Invalid editor type')
  }
})
```

> **參考範例：** [full-form-container.vue](file:///Users/gypinchiu/projects/chiaozhe/idid/house168-nuxt/house168-nuxt/components/pages/shared/houses/show-container/full-form-container.vue#L214-L222)
