# M Component Guideline

**版本：** 1.2
**最後更新：** 2025-12-11

## 目錄

- [1. 概念](#1-概念)
- [2. 目的與價值](#2-目的與價值)
  - [2.1 以 Model 為中心的設計](#21-以-model-為中心的設計)
  - [2.2 集中管理](#22-集中管理)
  - [2.3 加入單元測試](#23-加入單元測試)
  - [2.4 表單與後台對應](#24-表單與後台對應)
  - [2.5 看到整個功能的全貌](#25-看到整個功能的全貌)
  - [2.6 獨立預覽環境](#26-獨立預覽環境)
  - [2.7 設計邏輯一致](#27-設計邏輯一致)
  - [2.8 便於使用：Convention over Configuration](#28-便於使用convention-over-configuration)
- [3. 與實際頁面、API 之間的定位說明](#3-與實際頁面api之間的定位說明)
- [4. 目錄結構](#4-目錄結構)
- [5. 設計原則](#5-設計原則)
  - [5.1 邏輯隔離優先於程式碼重用](#51-邏輯隔離優先於程式碼重用)
  - [5.2 避免互相混用](#52-避免互相混用)
  - [5.3 角色切換](#53-角色切換)
  - [5.4 根據元件屬性分類](#54-根據元件屬性分類)
  - [5.5 使用 @mComponents 別名引入](#55-使用-mcomponents-別名引入)
- [6. 元件類型說明](#6-元件類型說明)
  - [6.1 button](#61-button)
  - [6.2 container](#62-container)
  - [6.3 section](#63-section)
  - [6.4 view-element](#64-view-element)
- [7. 使用方式](#7-使用方式)
- [8. 預覽環境](#8-預覽環境)

---

## 1. 概念

M Component (Model Component) 是將特定 **Model** 相關的 Vue 元件統一放在一個目錄下管理的設計模式。

**核心思想:**

- 每個 Model 都有自己的 m-component 目錄
- 所有與該 Model 相關的前端元件都集中管理
- 元件按照功能類型（button、container、section、view-element）分類

**兩大核心原則:**

1. **與 Model 完全耦合**
   - 所有元件參數（除了 input 元件使用 `v-model` 外）都使用 `:resource` 作為 props
   - 一切元件都以 Model 為中心建立
   - 元件存在的唯一目的就是服務該 Model

2. **功能區塊明確分工**
   - `container/` - 容器元件（表單容器、檢視容器）
   - `section/` - 區塊與輸入元件（表單區塊、檢視區塊、表單輸入）
   - `view-element/` - 檢視元素（純顯示元件）
   - `button/` - 操作按鈕（API 呼叫、開啟表單）
   - 各司其職，職責清晰

**路徑結構:**

```
app/javascript/entrypoints/shared/components/m-component/
├── member/                # 會員相關元件
├── obj-report/            # 驗屋報告相關元件
├── obj-staging/           # Staging 相關元件
├── obj-renovation/        # 裝修相關元件
├── obj-report-design/     # 報告設計相關元件
├── store/                 # 店家相關元件
├── order/                 # 訂單相關元件
├── product/               # 產品相關元件
├── brand/                 # 品牌相關元件
├── point/                 # 點數相關元件
├── vip-drawing-plan/      # VIP 製圖方案相關元件
├── crawler-house/         # 爬蟲房屋相關元件
├── community/             # 社區相關元件
├── sys-city/              # 系統城市相關元件
├── sys-district/          # 系統區域相關元件
├── sys-road/              # 系統道路相關元件
├── sys-post/              # 系統文章相關元件
├── member-subscription/   # 會員訂閱相關元件
├── order-payment/         # 訂單付款相關元件
├── common/                # 共用元件
├── admin/                 # Admin 專用元件
└── ...其他 Model
```

> **Note**: 本專案使用 kebab-case 命名（如 `obj-report`、`container`、`section`），與其他專案可能使用的 snake_case（如 `obj_report`、`form_input`）不同。

## 2. 目的與價值

### 2.1 以 Model 為中心的設計

- **跳開角色分類**：不再以 admin/member/store 角色來組織元件
- **以業務模型為核心**：圍繞 Member、ObjReport、Order 等業務模型組織
- **避免重複開發**：不同角色看到的其實是同一個 Model 的不同狀態或權限
- **便於理解業務流程**：所有相關元件集中在一起，容易理解完整的業務邏輯

### 2.2 集中管理

- 由於很多 Model 參與的角色有多個（例如訂單有 admin, member, store）
- 避免相關元件散落在各個頁面上
- 集中管理容易看到功能全貌

### 2.3 加入單元測試

- 元件集中管理後，更容易撰寫單元測試
- 特別是 form_input 可以導入 Cypress 進行 E2E 測試
- 每個元件都可以獨立測試，提高測試覆蓋率
- 透過 Showcase 頁面可以快速驗證元件行為

### 2.4 表單與後台對應

- `container/` 目錄中的表單容器元件（`m-xxx-form-container.vue`）名稱可以與後台 `_form.rb` 互相對應欄位
- 方便前後台對應查找與管理

### 2.5 看到整個功能的全貌

- 透過所有元件的展示，可以理解整個功能在網站上的全貌
- 新進開發者可以快速了解該 Model 的前端實作

### 2.6 獨立預覽環境

- 很多畫面要看到結果，必須進入特定狀態才能看到
- 某些功能狀態非常多，很難達到該畫面的狀態
- 可以透過預覽環境直接看到各種狀態的結果

### 2.7 設計邏輯一致

- **同類型元件集中管理**：
  - 過去同類型的元件散落在各頁面裡面（admin/partner/kolcenter），很難找到並參考
  - 現在所有檔案都放在同一個目錄下，可以輕鬆瀏覽與互相參考
- **同類型元件架構統一**：
  - `button/` 目錄內的所有按鈕元件設計邏輯一致，可以快速互相參考
  - `container/` 目錄內的元件都遵循 `v-form-container`、`v-show-container` 的架構設計
  - `section/` 目錄內的元件包含表單區塊、檢視區塊與輸入元件
  - `view-element/` 目錄內的元件都是純讀取顯示，結構相似
- **降低學習成本**：看過一個元件的實作，就能理解同類型其他元件的結構
- **提高開發效率**：複製同類型元件修改，而不是從零開始
- **便於 AI 輔助**：統一的規則讓 AI 可以透過 Model 產生對應的元件
- **確保開發品質**：規則統一減少不一致的實作方式

### 2.8 便於使用：Convention over Configuration

- **統一的參數命名**：除了 input 元件使用 `v-model`，其他元件只需要傳 `:resource` 即可
- **減少認知負擔**：不需要記憶每個元件的特殊參數名稱
- **提高開發效率**：複製貼上就能用，降低出錯機率

**使用範例：**

```vue
<template lang="pug">
  // 檢視元件
  m-state-view(:resource="member")
  m-short-info-view(:resource="member")
  m-avatar-view(:member="member")

  // 按鈕元件
  m-login-button(:resource="member")
  m-toggle-is-admin-button(:resource="member")
  m-transfer-point-button(:resource="member")

  // 表單輸入元件使用 v-model
  m-name-input(v-model="form.name")
  m-phone-input(v-model="form.phone")
</template>

<script setup lang="ts">
import { ref } from 'vue'

// 只需要準備一個 resource 物件
const member = ref({
  id: 1,
  name: '測試會員',
  phone: '0912345678'
  // ... 其他屬性
})

// 表單資料另外管理
const form = reactive({
  name: '',
  phone: ''
})
</script>
```

## 3. 與實際頁面、API 之間的定位說明

### 3.1 架構演進

**原本的架構：**

- 各個頁面（Admin/Partner/KOL）各自與 store action 對接
- 每個頁面都要處理自己的 API 呼叫
- 相同的 API 邏輯在不同頁面重複實作
- 難以確保不同頁面的元件行為一致

**現在的架構：**

- 大部分的 API 都接在 M 元件上
- 各頁面透過引用 M 元件來使用功能
- M 元件內部統一處理 store action 呼叫
- 確保元件屬性與行為在所有頁面保持一致

### 3.2 完整架構圖

以下是一個 Model（以 Member 為例）的完整功能架構：

```
┌─────────────────────────────────────────────────────────────────────┐
│                           使用者界面層                                │
├─────────────┬─────────────┬─────────────┬─────────────────────────┤
│  Admin      │  Member     │  Store      │  Guest                  │
│  page       │  page       │  page       │  page                   │
└─────┬───────┴──────┬──────┴──────┬──────┴──────┬──────────────────┘
      │              │             │             │
      └──────────────┴─────────────┴─────────────┘
                     │
      ┌──────────────▼──────────────────────────────────────┐
      │           前端元件層 (M Components)                  │        ┌─────────────────────┐
      │  ┌────────────────────────────────────────────┐    │◄───────┤  show case page     │
      │  │  button/  container/                       │    │        │  (開發預覽工具)      │
      │  │  section/  view-element/                   │    │        └─────────────────────┘
      │  └────────────────────────────────────────────┘    │
      └──────────────┬──────────────────────────────────────┘
                     │
      ┌──────────────▼──────────────────┐
      │   Store action (Vuex)           │  ← 狀態管理
      │      Model.ts (TypeScript)      │
      └──────────────┬──────────────────┘
                     │
      ┌──────────────▼──────────────────┐
      │       controller.rb             │  ← 後端 API
      └──────────────┬──────────────────┘
                     │
      ┌──────────────▼──────────────────┐
      │        service.rb               │  ← 業務邏輯        ┌─────────────────────┐
      └─────────────────────────────────┘                   │     form.rb         │
                     │                                      │   (表單驗證)         │
      ┌──────────────▼──────────────────┐                   └─────────────────────┘
      │         model.rb                │  ← 資料模型
      └─────────────────────────────────┘
```

**架構說明：**

- **使用者界面層**：Admin/Member/Store/Guest 等不同角色看到的真實頁面，都共用相同的 M Components
- **M Components**：統一管理的前端元件，按類型分類
  - **按鈕元件（button/）**：內部處理 store action 呼叫，觸發 API 請求
  - **容器元件（container/）**：整合表單提交、資料展示等完整功能
  - **區塊元件（section/）**：表單區塊、檢視區塊與表單輸入元件
  - **檢視元件（view-element/）**：純讀取，只負責顯示資料
- **Showcase 頁面**：與真實頁面平行的預覽環境，使用 mock data 展示該 Model 的所有元件
- **Store/Model.ts**：前端狀態管理與資料模型
- **controller.rb**：處理 API 請求
- **service.rb**：封裝業務邏輯
- **form.rb**：表單物件與驗證邏輯（與 service 平行）
- **model.rb**：資料庫模型與資料驗證

### 3.3 API 呼叫流程

**舊的方式（分散在各頁面）：**

```vue
<!-- admin/member/show.vue -->
<template>
  <button @click="handleToggleAdmin">切換管理員</button>
</template>
<script>
const handleToggleAdmin = async () => {
  await store.dispatch('members/toggleIsAdmin', { id: member.id })
  // 每個頁面都要寫一次
}
</script>
```

**新的方式（集中在 M 元件）：**

```vue
<!-- admin/member/show.vue -->
<template>
  <!-- 直接使用 M 元件，API 邏輯已封裝在元件內 -->
  <m-toggle-is-admin-button :resource="member" @data-updated="refresh" />
</template>

<!-- m-component/member/button/m-toggle-is-admin-button.vue -->
<script setup>
// API 邏輯統一在元件內處理
const handleToggle = async () => {
  await store.dispatch('members/toggleIsAdmin', { id: props.resource.id })
  emit('data-updated')
}
</script>
```

**優點：**

1. **確保一致性**：所有頁面使用相同的元件，行為完全一致
2. **減少重複**：API 邏輯只寫一次
3. **易於維護**：修改 API 邏輯只需改一個地方
4. **降低錯誤**：避免不同頁面實作不一致導致的 bug

這個架構確保了：

1. **多角色共用**：不同角色頁面共用相同元件，只透過 `currentUserType` 控制顯示差異
2. **開發與生產分離**：Showcase 頁面僅用於開發預覽，不影響真實使用者頁面
3. **前後端分離**：前端元件透過 Store action 與後端 API 溝通
4. **職責分明**：每一層都有明確的職責範圍
5. **API 集中管理**：M 元件統一處理 API 呼叫，確保所有頁面行為一致

## 4. 目錄結構

每個 Model 的 m-component 目錄下，按功能類型組織：

```
m-component/[model-name]/
├── button/                  # 操作按鈕（API 呼叫、開啟表單）
│   └── association/         # 關聯關係映射按鈕
├── container/               # 容器元件（表單容器、檢視容器）
│   └── association/         # 關聯關係映射容器
├── section/                 # 區塊元件（表單區塊、檢視區塊、輸入元件）
│   └── association/         # 關聯關係映射區塊
└── view-element/            # 檢視元素（純顯示、小型元件）
    └── association/         # 關聯關係映射檢視元素
```

**目錄分類說明：**

| 目錄            | 用途             | 包含內容                                                 |
| --------------- | ---------------- | -------------------------------------------------------- |
| `button/`       | 操作按鈕         | 處理 API 呼叫或開啟表單                                  |
| `container/`    | 容器元件         | 表單容器（含 store action）、檢視容器（資料展示）        |
| `section/`      | 區塊與輸入元件   | 表單區塊、檢視區塊、表單輸入元件                         |
| `view-element/` | 檢視元素         | 純讀取的小型顯示元件（badge、chart、map 等）             |

> **Note**: 本專案使用 kebab-case 目錄命名（如 `container`、`view-element`），與其他專案可能使用的 snake_case（如 `form_container`、`view_element`）不同。

### 4.1 association/ 子目錄規則

**目的：**

- 將「關聯關係映射」的元件與「純資源本身」的元件分離
- 提高元件組織的清晰度，讓開發者快速識別元件用途

**使用時機：**

當元件主要處理的是「兩個或多個 Model 之間的關聯關係」時，應放入 `association/` 子目錄。

**判斷標準：**

1. **純資源元件（放在根目錄）**

   - 只處理該 Model 本身的屬性
   - 不涉及其他 Model 的資料
   - 例如：`m-state-view.vue`、`m-name-input.vue`

2. **關聯關係元件（放在 association/）**
   - 處理該 Model 與其他 Model 的關聯
   - 需要讀取或操作關聯 Model 的資料
   - 例如：`m-city-title-view.vue`（SysRoad 與 SysCity 的關聯）

**命名規則：**

```
# 根目錄元件（純資源）
m-[attribute]-[type].vue

# association 元件（關聯關係）
m-[related-model]-[feature]-[type].vue
```

**範例對比：**

```
# ✓ 正確：純資源元件放在根目錄
view-element/
├── m-state-view.vue              # Member 本身的狀態
├── m-avatar-view.vue             # Member 本身的頭像
└── m-role-view.vue               # Member 本身的角色

# ✓ 正確：關聯關係元件放在 association/
view-element/association/
├── m-city-title-view.vue         # SysRoad ↔ SysCity
└── m-store-short-info-view.vue   # Member ↔ Store
```

**實際範例：member Model**

```
member/
├── button/
│   ├── m-login-button.vue                   # 純資源：登入操作
│   ├── m-toggle-is-admin-button.vue         # 純資源：切換管理員
│   ├── m-transfer-point-button.vue          # 純資源：轉移點數
│   └── m-link-line-account-button.vue       # 關聯：LINE 帳號
│
├── container/
│   ├── m-link-line-account-form-container.vue     # 關聯：LINE 帳號綁定表單
│   └── m-transfer-assets-to-store-form-container.vue # 關聯：轉移資產到店家
│
├── section/
│   ├── m-expired-days-input.vue             # 純資源：過期天數輸入
│   └── m-agent-info-brand-autocomplete.vue  # 關聯：品牌自動完成
│
└── view-element/
    ├── m-avatar-view.vue                    # 純資源：頭像
    ├── m-role-view.vue                      # 純資源：角色標籤
    ├── m-short-info-view.vue                # 純資源：簡要資訊
    └── m-points-status-view.vue             # 純資源：點數狀態
```

**為什麼需要這個規則：**

1. **清晰的職責分離**

   - 一眼就能看出哪些元件處理資源本身
   - 哪些元件處理關聯關係

2. **降低認知負擔**

   - 根目錄元件數量減少，更容易瀏覽
   - 關聯元件集中管理，便於維護

3. **避免命名衝突**

   - 關聯元件的命名更清晰（包含關聯 Model 名稱）
   - 不會與純資源元件混淆

4. **便於重構**

   - 如果關聯關係改變，只需調整 association/ 中的元件
   - 純資源元件不受影響

5. **符合領域模型**
   - 反映真實的業務模型關係
   - 讓程式碼結構與業務邏輯對應

**注意事項：**

- `association/` 是單數形式，不是 `associations/`
- 每個元件類型目錄下都可以有自己的 `association/` 子目錄
- 如果元件同時處理多個關聯，命名時優先使用「主要關聯」的 Model 名稱

### 4.2 實際範例：obj-report 目錄結構

以下是一個完整的 Model 範例，展示 4 個資料夾的使用方式：

```
obj-report/
├── button/                              # 14+ 按鈕元件
│   ├── m-preview-button.vue            # 預覽 PDF 按鈕
│   ├── m-delete-button.vue             # 刪除按鈕
│   ├── m-edit-button.vue               # 編輯按鈕
│   ├── m-download-button.vue           # 下載按鈕
│   ├── m-environment-selection-button.vue        # 開啟環境選擇 Modal
│   ├── m-crawler-house-selection-form-button.vue # 開啟爬蟲房屋選擇表單
│   └── m-unfilled-list-button.vue      # 顯示未填寫欄位清單
│
├── container/                           # 20+ 容器元件
│   ├── m-environment-selection-form-container.vue          # 環境選擇表單容器
│   ├── m-crawler-house-selection-form-container.vue        # 爬蟲房屋選擇容器
│   │   ├── filter-section.vue                              # 篩選區塊
│   │   ├── search-form-section.vue                         # 搜尋表單區塊
│   │   ├── table-section.vue                               # 表格區塊
│   │   └── pagination.vue                                  # 分頁元件
│   ├── m-deal-registration-house-selection-form-container.vue  # 實價登錄房屋選擇
│   ├── m-address-lat-lng-form-container.vue                # 地址經緯度輸入
│   ├── m-preview-pdf-view-container.vue                    # PDF 預覽檢視容器
│   └── m-not-completed-view-container.vue                  # 未完成狀態容器
│
├── section/                             # 40+ 區塊與輸入元件
│   ├── m-basic-info-form-section.vue                       # 基本資訊表單區塊
│   ├── m-environment-section.vue                           # 環境資訊區塊
│   ├── m-crawler-house-section.vue                         # 爬蟲房屋資訊區塊
│   │   ├── crawler-selection-form.vue                      # 爬蟲選擇表單
│   │   ├── new-crawler-form-container.vue                  # 新增爬蟲表單
│   │   └── edit-form-container.vue                         # 編輯表單
│   ├── m-agent-info-section.vue                            # 經紀人資訊區塊
│   ├── m-price-estimation-section.vue                      # 價格估算區塊
│   ├── m-pros-and-cons-section.vue                         # 優缺點區塊
│   ├── m-pdf-cover-view-section.vue                        # PDF 封面檢視區塊
│   ├── m-pdf-basic-info-view-section.vue                   # PDF 基本資訊檢視
│   ├── m-pdf-environments-view-section.vue                 # PDF 環境檢視
│   ├── m-community-input.vue                               # 社區輸入元件
│   ├── m-house-type-select.vue                             # 房屋類型選擇
│   └── m-usage-select.vue                                  # 使用分區選擇
│
└── view-element/                        # 6+ 檢視元素
    ├── m-badge.vue                                         # 徽章顯示
    ├── m-map-view.vue                                      # 地圖顯示
    ├── m-short-info.vue                                    # 簡要資訊
    ├── m-cover-photo.vue                                   # 封面照片
    ├── m-stats-table.vue                                   # 統計表格
    └── m-trend-chart.vue                                   # 趨勢圖表
```

**目錄使用說明：**

- **button/**: 包含所有觸發動作的按鈕，包括直接操作（刪除、編輯）和開啟 Modal 的按鈕
- **container/**: 包含表單容器（如選擇表單）和檢視容器（如 PDF 預覽），複雜的容器可以有子目錄存放相關元件
- **section/**: 包含大型表單區塊（可編輯）、PDF 檢視區塊（唯讀）、以及特定領域的輸入元件
- **view-element/**: 包含小型、可重用的純顯示元件，如徽章、圖表、地圖等

**範例：store 目錄（4 資料夾結構）**

```
store/
├── button/
│   ├── m-approve-button.vue
│   ├── m-new-button.vue
│   └── ...
├── container/
│   ├── m-basic-info-form-container.vue
│   ├── m-detail-view-container.vue
│   └── ...
├── section/
│   ├── m-info-form-section.vue
│   ├── m-name-input.vue
│   └── ...
└── view-element/
    ├── m-short-info-view.vue
    ├── m-status-badge.vue
    └── ...
```

## 5. 設計原則

**M Component 的兩大核心原則:**

1. **第一原則：與 Model 完全耦合**
   - 所有參數（除了 input 元件以外）都以 `:resource` 作為 props
   - 一切元件都以 Model 為中心建立
   - 元件完全服務於該 Model，不考慮跨 Model 重用

2. **第二原則：功能區塊明確分工**
   - `container/`, `section/`, `view-element/`, `button/` 各司其職
   - 每個目錄有明確的職責範圍
   - 不同類型的元件不混用

以下是詳細的設計原則說明：

### 5.1 邏輯隔離優先於程式碼重用

**設計理念:**

M Component 的主要目的不是為了在不同地方重複使用，而是為了**邏輯隔離**與**維護性**。

**核心原則:**

1. **保持父元件簡潔**
   - 即使子元件不會被其他地方使用，仍應拆分出來
   - 避免 container 或 section 的 script 區塊變得過於龐大
   - 每個元件專注於單一職責

2. **便於參考與複製**
   - 雖然不同 Model 的元件不會互相 import
   - 但可以作為其他 Model 的**參考範本**
   - 方便**乾淨地複製**並根據需求調整

**實際範例:**

以 `table-section.vue` 為例，如果不拆分元件:

```vue
<!-- ❌ 不拆分:script 會變得很混亂 -->
<template lang="pug">
tr
  td
    //- 30 行的 checkbox 邏輯
    template(v-if="!isMaxSelected")
      v-checkbox(...)
    template(v-else)
      template(v-if="modelValue.includes(resource.id)")
        v-checkbox(...)
      template(v-else)
        v-tooltip
          template(#activator)
            v-checkbox(disabled)
          template(#default)
            p 已勾選額滿，請去已選擇取消
  td
    //- 其他欄位...
</template>

<script>
// script 會包含:
// - checkbox 顯示邏輯
// - toggleResource 業務邏輯
// - 其他欄位處理
// - 各種 computed
// ... 變得很難維護
</script>
```

拆分後:

```vue
<!-- ✅ 拆分:職責清晰 -->
<template lang="pug">
tr
  td
    m-selection-checkbox-input(
      :resource-id="resource.id"
      :is-selected="modelValue.includes(resource.id)"
      :is-max-selected="isMaxSelected"
      @update:modelValue="(value) => toggleResource(resource, value)"
    )
  td
    m-deal-date-view(:resource="resource")
  td
    m-address-view(:resource="resource")
  //- 其他欄位...
</template>

<script>
// script 只需要包含:
// - toggleResource (核心業務邏輯)
// - selectableResources (資料過濾)
// - 其他必要的邏輯
// ... 清爽易維護
</script>
```

**為什麼這樣設計:**

| 考量點 | 說明 |
| ------ | ---- |
| **可讀性** | 打開 `table-section.vue`，一眼就能看出有哪些欄位和功能 |
| **可維護性** | 要修改 checkbox 邏輯？去 `m-selection-checkbox-input.vue`；要修改日期顯示？去 `m-deal-date-view.vue` |
| **可測試性** | 每個小元件都可以單獨測試，職責明確 |
| **知識傳遞** | 新成員可以從現有 Model 學習模式，複製到新 Model |

**跨 Model 的元件設計:**

```
m-component/
├── deal-registration-house/
│   └── form-input/
│       └── m-selection-checkbox-input.vue  # deal-registration-house 專用
└── crawler-house/
    └── form-input/
        └── m-selection-checkbox-input.vue  # crawler-house 專用
```

- 兩個元件名稱相同，但**邏輯可能有細微差異**
- **不共用**，各自獨立維護
- 但可以互相**參考與複製**
- 未來如果需要調整其中一個，不會影響另一個

### 5.2 避免互相混用

**建議:**

- 例如 partner 不要 import admin 的元件，或是顛倒
- 寫於該 Model 目錄的元件，表示其唯一性
- 不會被其他 Model 的頁面呼叫

**例外情況:**

- 如果真的需要跨 Model 使用，應該考慮將元件提升到共用層級
- 或是重新評估元件的歸屬

### 5.3 角色切換

**如果該元件畫面有角色的差異:**

- 可以使用 `current-user-type` props 去做權限控制
- 目前是使用 props，未來會考慮調整為 `inject('currentUserType')` 或 `instance.currentUser`

**建議：角色差異應該是「權限」而非「畫面」**

```vue
<!-- ✓ 建議寫法：同一個畫面，不同權限 -->
<template>
  <div class="member-detail">
    <!-- 所有角色都看到的資訊 -->
    <h1>{{ resource.name }}</h1>
    <m-role-view :resource="resource" />
    <m-short-info-view :resource="resource" />

    <!-- 根據權限顯示不同操作 -->
    <div class="actions">
      <m-toggle-is-admin-button v-if="canToggleAdmin" :resource="resource" />
      <m-transfer-point-button v-if="canTransferPoint" :resource="resource" />
    </div>
  </div>
</template>

<script setup>
const canToggleAdmin = computed(() => currentUserType === 'Admin')
const canTransferPoint = computed(
  () => currentUserType === 'Admin' || currentUserType === 'Store'
)
</script>

<!-- ✗ 另一種寫法：完全不同的畫面 -->
<template>
  <admin-view v-if="currentUserType === 'Admin'" />
  <store-view v-else-if="currentUserType === 'Store'" />
  <member-view v-else />
  <!-- 這會導致 80% 的程式碼重複 -->
</template>
```

**使用 provide/inject 簡化 props 傳遞：**

```vue
<!-- 在 admin/partner/promoter 的 root layout -->
<script setup>
provide('currentUserType', 'Admin') // 或 'Partner', 'PromoterMember'
</script>

<!-- 在元件中使用 -->
<script setup>
const currentUserType = inject('currentUserType', 'Guest')

// 不需要每層都傳 props
const canApprove = computed(
  () => currentUserType === 'Admin' && props.resource.state === 'under_review'
)
</script>
```

### 5.4 根據元件屬性分類

- **根據元件屬性分類**，而非根據使用者類型（admin, partner, etc.）分類
- 相同屬性的元件放在一起可以讓開發更有組織性
- 所有元件按照其功能屬性，放入對應的子目錄中

元件類型包括：

- `button/` - 操作按鈕（包含直接操作和 Modal 型）
- `container/` - 容器元件（表單容器、檢視容器）
- `section/` - 區塊與輸入元件（表單區塊、檢視區塊、表單輸入）
- `view-element/` - 檢視元素（純顯示元件）

詳細說明請見下一章節。

### 5.5 使用 @mComponents 別名引入

**為什麼使用 @mComponents：**

- 簡化 import 路徑，提高可讀性
- 統一引入方式，降低認知負擔
- 避免相對路徑的複雜性

**路徑位置：**

```
@mComponents → app/javascript/entrypoints/shared/components/m-component
```

**引入方式：**

```vue
<script setup>
// 標準格式：@mComponents/[model-name]/[type]/[component-name].vue
import mAvatarView from '@mComponents/member/view-element/m-avatar-view.vue'
import mLoginButton from '@mComponents/member/button/m-login-button.vue'
import mExpiredDaysInput from '@mComponents/member/section/m-expired-days-input.vue'
</script>
```

**使用範例：**

```vue
<script setup>
// ✓ 正確：使用 @mComponents 別名
import mUsageView from '@mComponents/crawler-house/view-element/m-usage-view.vue'
import mHouseTypeView from '@mComponents/crawler-house/view-element/m-house-type-view.vue'
import MAgreementFormSection from '@mComponents/order/section/m-agreement-form-section.vue'

// ✗ 錯誤：使用完整路徑（過於冗長）
import mAvatarView from '@sharedComponents/m-component/member/view-element/m-avatar-view.vue'

// ✗ 錯誤：使用相對路徑（難以維護）
import mAvatarView from '../../../shared/components/m-component/member/view-element/m-avatar-view.vue'
</script>
```

**優點：**

1. **路徑簡潔**：減少冗長的路徑字串
2. **易於搜尋**：全域搜尋 `@mComponents` 可快速找到所有引用
3. **減少錯誤**：避免相對路徑計算錯誤
4. **統一風格**：所有 M Component 使用相同引入方式

---

## 6. 元件類型說明

### 6.1 button

**用途:**

- 專門處理有 API 的 button
- 或是打開表單的 button

**命名規則:**

- `m-xxxxx-button.vue`

**存放位置:**

- `button/` 目錄

**button 元件分類:**

button 元件根據功能可分為兩種類型：

#### 1. 直接操作型（v-button, v-link）

直接載入連結或觸發事件，不需要額外的 container。

**範例：**

- `components/m-component/obj-house/button/m-edit-button.vue` - 跳轉到編輯頁面
- `components/m-component/obj-house/button/m-publish-publication-button.vue` - 直接呼叫 API 刊登物件
- `components/m-component/obj-house/button/m-batch-touch-button.vue` - 批量更新操作

```vue
<!-- button/m-publish-publication-button.vue -->
<template lang="pug">
v-button(
  v-if="resource.isMyPublicationPublished()"
  :loading="isLoading"
  @click="showConfirmation"
  type="success-border"
)
  | 刊登
</template>

<script setup lang="ts">
import vButton from '~/components/styles/common/v-button.vue'
import * as memberHouseApi from '~/service/frontend_api/member/house'

const props = defineProps<{
  resource: ObjHouse
  currentUserType: 'Member' | 'Store'
}>()

const isLoading = ref(false)

const showConfirmation = async () => {
  isLoading.value = true
  await memberHouseApi.publishPublication({ model: props.resource })
  isLoading.value = false
}
</script>
```

#### 2. Modal 型（v-modal-button, v-modal-link）

打開 Modal 並載入 container 元件，container 元件會放在 `container/` 目錄下。

**範例：**

- `components/m-component/store/button/m-new-button.vue` - 打開新增 Store 的 Modal

```vue
<!-- button/m-new-button.vue -->
<template lang="pug">
v-modal-button(
  :modal-title="$t('store.actions.new')"
  :modal-component="mNewFormContainer"
  @data-updated="emit('data-updated')"
)
  | 新增店家
</template>

<script setup lang="ts">
import vModalButton from '~/components/styles/common/v-modal-button.vue'
import mNewFormContainer from '../container/m-new-form-container.vue'

const emit = defineEmits(['data-updated'])
</script>
```

**button 型態對應表：**

| 按鈕類型   | 使用元件         | 用途               | Container 位置   |
| ---------- | ---------------- | ------------------ | ---------------- |
| 直接操作   | v-button, v-link | 跳轉連結、呼叫 API | 不需要 container |
| Modal 表單 | v-modal-button   | 打開 Modal 表單    | container/ 目錄  |
| Modal 檢視 | v-modal-button   | 打開 Modal 檢視    | container/ 目錄  |

### 6.2 container

**用途:**

- 處理全網站針對該 Model 的容器元件
- 包含表單容器（Form Container）和檢視容器（View Container）

**命名規則:**

- **表單容器**: `m-xxxxxx-form-container.vue`
- **檢視容器**: `m-xxxxxx-view-container.vue`

**存放位置:**

- `container/` 目錄

#### 表單容器（Form Container）

**用途:**
- 完整的表單功能，包含 store action 呼叫
- Modal 彈窗中的表單（如選擇器、編輯器）
- 複雜的多步驟表單流程

**特點:**
- 包括 store 的 action 呼叫
- 名稱上可以與後台的 form 做名稱上的互相呼應，方便前後台對應查找

**範例：表單容器**

```vue
<!-- container/m-environment-selection-form-container.vue -->
<template lang="pug">
v-form-container(
  style-type="admin-modal-v1"
)
  template(#header='')
    .title 選擇周邊環境
  template(#body='')
    m-map-view(:markers="markers")
    m-environment-list(
      v-model="selectedItems"
      :items="environmentItems"
    )
  template(#footer="")
    v-button(@click="handleSubmit") 確認選擇
</template>

<script setup>
import { reactive, computed } from 'vue'
import vFormContainer from '~/components/styles/container/v-form-container.vue'

const props = defineProps({
  resource: { type: Object, required: true }
})

const emit = defineEmits(['update:modelValue'])
// ... 其他邏輯
</script>
```

#### 檢視容器（View Container）

**用途:**
- 資料展示的容器元件
- 詳情頁面的展示容器
- PDF 預覽、報告檢視等

**範例：檢視容器**

```vue
<!-- container/m-preview-pdf-view-container.vue -->
<template lang="pug">
.m-preview-pdf-view-container
  component(
    :is="pageComponent"
    :resource="resource"
  )
</template>

<script setup>
import { computed } from 'vue'
import mPdfCoverViewSection from '~/components/m-component/obj-report/section/m-pdf-cover-view-section.vue'
import mPdfBasicInfoViewSection from '~/components/m-component/obj-report/section/m-pdf-basic-info-view-section.vue'

const props = defineProps({
  resource: { type: Object },
  component: { type: String }
})

const pageComponent = computed(() => {
  return {
    'cover-page': mPdfCoverViewSection,
    'basic-info-page': mPdfBasicInfoViewSection,
    // ... 其他頁面映射
  }[props.component]
})
</script>
```

### 6.3 section

**用途:**

- 將大型表單或檢視內容分段管理
- 包含表單區塊（Form Section）、檢視區塊（View Section）、以及表單輸入元件（Form Input）
- 當 container 檔案內容太大時，透過 section 將其分離

**命名規則:**

- **表單區塊**: `m-xxxxxx-form-section.vue` 或 `m-xxxxxx-section.vue`
- **檢視區塊**: `m-pdf-xxxxxx-view-section.vue` 或 `m-xxxxxx-view-section.vue`
- **表單輸入**: `m-xxxxxx-input.vue` 或 `m-xxxxxx-select.vue`

**存放位置:**

- `section/` 目錄

#### 表單區塊（Form Section）

**用途:**
- 多欄位的可編輯表單區塊
- 包含相關聯的一組表單欄位

**範例：表單區塊**

```vue
<!-- section/m-basic-info-form-section.vue -->
<template lang="pug">
.m-basic-info-form-section
  v-field(label="地址")
    m-address-input(v-model="form.address")

  v-field(label="建物類型")
    m-house-type-select(v-model="form.houseType")

  v-field(label="坪數")
    v-input(
      v-model="form.area"
      type="number"
      suffix="坪"
    )
</template>

<script setup>
const props = defineProps({
  form: { type: Object, required: true }
})
</script>
```

#### 檢視區塊（View Section）

**用途:**
- 唯讀的資料展示區塊
- 常用於 PDF 生成、報告檢視等

**範例：檢視區塊**

```vue
<!-- section/m-pdf-basic-info-view-section.vue -->
<template lang="pug">
.m-pdf-basic-info-view-section
  .info-row
    .label 地址
    .value {{ resource.address }}

  .info-row
    .label 建物類型
    .value {{ resource.houseTypeText }}

  .info-row
    .label 坪數
    .value {{ resource.area }} 坪
</template>

<script setup>
const props = defineProps({
  resource: { type: Object, required: true }
})
</script>
```

#### 表單輸入元件（Form Input）

**用途:**
- 特定領域的輸入元件
- 以 Model 的「欄位 attribute」為單位
- 封裝複雜的輸入邏輯

**範例:**
- `m-community-input.vue` - 社區輸入（含搜尋功能）
- `m-house-type-select.vue` - 房屋類型選擇
- `m-usage-select.vue` - 使用分區選擇

**概念對比:**

- **原本寫法:** `<v-input v-model="form.name" />`
- **現在做法:** `<m-name-input v-model="form.name" />`

**目的:**

1. **將複雜邏輯包覆起來**
   - 很多 input 常常牽扯到複雜的邏輯（API 查詢、自動完成、驗證等）
   - 封裝後使用簡單：`<m-community-input v-model="form.community" />`

2. **很多頁面可以共用**
   - 同一個 Model 的不同表單都可以使用同一個 input 元件

3. **集中起來，方便參考與管理**

4. **未來會導入 Cypress 測試**
   - 針對每個 input 元件做單元測試

5. **讓規則統一，方便 AI 協助開發**

**範例：表單輸入元件**

```vue
<!-- section/m-house-type-select.vue -->
<template lang="pug">
v-select(
  v-model="localValue"
  :options="houseTypeOptions"
  label="建物類型"
  placeholder="請選擇建物類型"
)
</template>

<script setup>
import { computed } from 'vue'
import vSelect from '~/components/styles/form-control/v-select/index.vue'

const props = defineProps({
  modelValue: { type: String }
})

const emit = defineEmits(['update:modelValue'])

const houseTypeOptions = [
  { label: '公寓', value: 'apartment' },
  { label: '華廈', value: 'mansion' },
  { label: '透天', value: 'townhouse' }
]

const localValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})
</script>
```

### 6.4 view-element

**用途:**

- 小型、可重用的純顯示元件
- 僅針對**純讀取**的元件管理
- 預設是以 Model attribute 為單位製作
- 與 section 的檢視區塊不同：view-element 更小更專注，section 更大更完整

**命名規則:**

- `m-xxxxxxx-view.vue`（使用 `-view` 結尾）
- 或特定功能名稱（如 `m-badge.vue`, `m-trend-chart.vue`）

**存放位置:**

- `view-element/` 目錄

**範例:**

- `m-badge.vue` - 徽章顯示元件
- `m-map-view.vue` - 地圖顯示元件
- `m-trend-chart.vue` - 趨勢圖表元件
- `m-stats-table.vue` - 統計表格元件
- `m-state-view.vue` - 狀態標籤，用於顯示全網站針對該 Model 的狀態標籤
- `m-avatar-view.vue` - 顯示會員頭像
- `m-role-view.vue` - 顯示角色標籤
- `m-short-info-view.vue` - 顯示簡要資訊

**範例程式碼:**

```vue
<!-- view-element/m-avatar-view.vue -->
<template lang="pug">
v-image(
  v-if="resource.avatar?.url"
  variant="user-avatar"
  :src="resource.avatar?.url"
  :dimension="dimension"
)
</template>

<script setup>
import { computed } from 'vue'
import vImage from '@sharedComponents/common/v-image.vue'

const props = withDefaults(
  defineProps<{
    resource: Object
    size?: 'is-small' | 'is-medium' | 'is-large'
  }>(),
  {
    size: 'is-small'
  }
)

const dimension = computed(() => {
  switch (props.size) {
    case 'is-small':
      return '24px'
    case 'is-medium':
      return '48px'
    case 'is-large':
      return '64px'
    default:
      return '32px'
  }
})
</script>
```

## 7. 使用方式

### 7.1 統一的 Props 命名（第一原則實踐）

**規則:**

1. 除了 `section` 目錄中的表單輸入元件以外，props 全部都是 `:resource="model"`
2. 使用 `resource` 而不使用具體的 model 名稱（如 `member`）
3. 這是「與 Model 完全耦合」原則的核心體現

**為什麼這是第一原則:**

M Component 存在的唯一目的就是服務該 Model，因此：

- **不需要抽象化**：元件就是為了這個 Model 而生，直接用 `:resource` 最直接
- **與 Model 綁定**：元件內部的所有邏輯都圍繞著這個 Model 的屬性與方法
- **不考慮重用**：不會在其他 Model 使用，所以不需要通用化的 props 命名

**實際好處:**

- **開發效率提升**：使用時不需要特別查看每個元件的 props 名稱是什麼，直接用 `:resource` 就對了
- **心智負擔降低**：不用記憶或思考「這個元件用的是 `:member` 還是 `:user` 還是 `:resource`」
- **複製貼上友善**：從一個 Model 的元件複製到另一個 Model 時，不需要改 props 名稱
- **統一性**：所有 m-component 元件都遵循同一個規則，降低學習成本

**實際使用體驗:**

```vue
<template>
  <!-- 不用查文件，直接用 :resource -->
  <m-avatar-view :resource="member" />
  <m-role-view :resource="member" />
  <m-short-info-view :resource="member" />

  <!-- 換成其他 Model 也是一樣 -->
  <m-state-view :resource="store" />
  <m-short-info-view :resource="store" />
</template>
```

**注意：**

- 目前程式碼中可能會看到 `:member="xxx"` 或其他具體命名
- 這些是舊的寫法，尚未統一調整
- 新元件請統一使用 `:resource="xxx"`

### 7.2 表單輸入元件的使用

**section 目錄中的表單輸入元件使用 v-model:**

```vue
<m-name-input v-model="form.name" />
<m-expired-days-input v-model="form.expiredDays" />
<m-agent-info-brand-autocomplete v-model="form.brand" />
```

### 7.3 在頁面中使用

**範例：show 頁面**

```vue
<template lang="pug">
v-show-container
  m-detail-view-container(:resource="member")
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import useStore from '@sharedComposables/use-store'

const route = useRoute()
const store = useStore()
const member = ref(null)

onMounted(async () => {
  member.value = await store.dispatch('members/show', {
    id: route.params.id
  })
})
</script>
```

**範例：表單頁面**

```vue
<template lang="pug">
v-form-page
  m-basic-info-form-container(
    :resource="member"
    @submit="handleSubmit"
  )
</template>

<script setup>
import { useRouter } from 'vue-router'
import useStore from '@sharedComposables/use-store'

const store = useStore()
const router = useRouter()

const handleSubmit = async (form) => {
  await store.dispatch('members/update', form)
  router.push('/members')
}
</script>
```

## 8. 預覽環境

### 8.1 存在的意義

- 很多畫面要看到結果，必須進入該狀態才能看到
- 但某些狀態非常多，很難到達該畫面的狀態
- 可以透過預覽環境看到其結果

### 8.2 預覽路徑

**通用格式:**

```
https://[domain]/dev/m_components/[model_name]
```

**範例:**

```
https://idid.test/dev/m_components/member
https://idid.test/dev/m_components/store
https://idid.test/dev/m_components/order
https://idid.test/dev/m_components/obj_report
```

### 8.3 如何使用 Showcase 頁面

在 Showcase 頁面中，你可以：

1. **切換元件** - 使用按鈕選單查看不同的 M Component
2. **查看顯示結果** - 看到元件在實際使用時的效果
3. **複製程式碼** - 查看程式碼範例區塊，直接複製使用

每個 Model 的 showcase 包含該 Model 的所有元件類型：

- button（操作按鈕）
- container（容器元件，包含表單容器與檢視容器）
- section（區塊元件，包含表單區塊、檢視區塊與輸入元件）
- view-element（顯示元件）

---

## 總結

### M Component 的兩大核心原則

#### 第一原則：與 Model 完全耦合

- 所有參數（除了 input 元件以外）都以 `:resource` 作為 props
- 一切元件都以 Model 為中心建立
- 元件存在的唯一目的就是服務該 Model
- 不考慮跨 Model 重用，專注於該 Model 的業務邏輯

#### 第二原則：功能區塊明確分工

- `container/` - 容器元件（表單容器、檢視容器）
- `section/` - 區塊與輸入元件（表單區塊、檢視區塊、表單輸入）
- `view-element/` - 檢視元素（純顯示元件）
- `button/` - 操作按鈕（API 呼叫、開啟表單）
- 各司其職，職責清晰，不混用

### 設計模式的核心價值

1. **集中管理** - 所有相關元件放在一起，容易理解完整流程
2. **邏輯隔離** - 保持父元件簡潔，每個元件專注於單一職責
3. **避免重複** - 相同的介面邏輯可以在不同角色間共用
4. **權限分離** - 角色只影響權限，不影響主要的顯示邏輯
5. **容易維護** - 前後台對應清楚，修改邏輯只需改一個地方
6. **可測試性** - 每個元件都可以獨立測試
7. **可重用性** - 同一個 Model 的不同頁面共用元件
8. **可預覽性** - 透過預覽環境快速檢視
9. **一致性** - 統一的命名與使用規則
10. **便於參考** - 可作為其他 Model 的參考範本，乾淨地複製

透過這套設計模式，可以讓團隊更有效率地開發與維護大型 Vue.js 應用程式，同時保持業務邏輯的完整性和一致性。

記住：**M Component 的核心不是為了重用，而是為了讓程式碼更好維護。**

---

## 附錄：設計參考案例

### 📝 案例討論：樣式元件的放置位置

以下是一個值得討論的案例，幫助我們思考元件放置的最佳實踐。

**案例：m-badge.vue（已調整）**

```vue
<!-- 調整前：放在 m-component/obj-report/view-element/m-badge.vue -->
<template lang="pug">
.m-badge(:class="[variantClass, alignClass]")
  slot
</template>

<script setup lang="ts">
const props = defineProps<{
  variant?: 'default' | 'date' | 'primary' | 'secondary'
  align?: 'center' | 'left'
}>()
</script>
```

**思考分析：**

| 檢查項目 | 結果 | 說明 |
| -------- | ---- | ---- |
| 是否需要 `:resource` prop？ | 否 | 只接收 `slot` 和樣式 props |
| 是否包含業務邏輯？ | 否 | 只做樣式渲染 |
| 是否可在任何地方使用？ | 是 | 不限於 obj-report |
| props 是否只有樣式控制？ | 是 | `variant`, `align` |

**建議：這類元件更適合放在 V Component 目錄下**

**調整後的做法：**

這個元件已被移到 `components/styles/common/v-tag/variants/v2.vue`，作為 `v-tag` 的一個 variant：

```vue
<!-- 調整後：使用 v-tag 的 v2 variant -->
<v-tag variant="v2" type="default" align="left">
  標籤內容
</v-tag>

<!-- 原本的 variant 改為 type -->
<!-- variant="date" → type="highlight" -->
<v-tag variant="v2" type="highlight" align="left">
  {{ formatROCDate(date) }}
</v-tag>
```

### 判斷參考流程

在建立新元件時，可以參考以下問題來決定放置位置：

```text
Q1: 這個元件是否需要 :resource prop 來顯示 Model 的資料？
    → 是 → 考慮放在 M Component
    → 否 → 繼續 Q2

Q2: 這個元件是否可以在「任何頁面」使用，不限於特定功能？
    → 是 → 考慮放在 V Component（components/styles/）
    → 否 → 繼續 Q3

Q3: 這個元件的 props 是否只有「樣式控制」(variant/type/size/align)？
    → 是 → 考慮放在 V Component（components/styles/）
    → 否 → 考慮放在 M Component
```

### M Component 範例參考

```vue
<!-- m-progress-badge-view.vue -->
<template lang="pug">
v-tag(:variant="labelVariant" :type="badgeType")
  | {{ progressText }}
</template>

<script setup lang="ts">
import vTag from '~/components/styles/common/v-tag/index.vue'

const props = defineProps<{
  resource: ObjReport  // ← 需要 Model 資料
}>()

// 包含業務邏輯
const badgeType = computed(() => {
  switch (props.resource.progress) {
    case 'completed': return 'success'
    case 'draft': return 'warning'
    default: return 'default'
  }
})

const progressText = computed(() => props.resource.progressText)
</script>
```

**設計思維：**

> M Component 專注於「業務邏輯」的封裝，V Component 專注於「樣式」的封裝。
>
> 如果元件只接收 `slot` 和樣式相關的 props（如 variant/type/size/align），放在 V Component 會更容易被重用。
