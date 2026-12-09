# YORIMICHI GACHA

ポーカールーム「YORIMICHI」のガチャWebページ

## 概要

お客さんに売るガチャシステムです。店舗のPCやタブレットで使用することを想定しています。

### 仕様

- **価格**: 1回 1,000 Y$
- **レアリティと金額**:
  - SSR: 10,000 Y$ (4%)
  - SR: 5,000 Y$ (12%)
  - R: 2,500 Y$ (24%)
  - N2: 1,000 Y$ (20%)
  - N: 500 Y$ (40%)
- **還元率**: 200%（平均払出額 2,000 Y$）
- **抽選**: 暗号学的に安全な乱数生成（crypto.getRandomValues）

### 機能

- 回数選択（1回 / 5回 / 10回）。合計金額を表示し、各回は独立・同じ確率（割引・おまけなし）
- 複数回は結果を一覧表示し、ベストレアリティを強調＋合計獲得額（Y$）を表示
- ガチャ演出（YORIMICHIチップが回転、開封、パーティクル）
- レアリティごとの演出（SSRは特に派手）
- 演出スキップ機能
- 効果音（Web Audio API生成、ミュート可能）
- レスポンシブデザイン（横長画面とスマホ対応）

## 使い方

GitHub Pagesで公開されています: [https://riku0927.github.io/yorimichi-gacha/](https://riku0927.github.io/yorimichi-gacha/)

ローカルで確認する場合は、index.htmlをブラウザで開いてください。

### デバッグモード

URLクエリで特定のレアリティを固定できます（本番UIには表示されません）:

- `?debug=ssr` - SSRを固定
- `?debug=sr` - SRを固定
- `?debug=r` - Rを固定
- `?debug=n2` - N2を固定
- `?debug=n` - Nを固定

## デザイン

YORIMICHIのロゴ（ポーカーチップ）のトーン＆マナーに合わせています。

- **ロゴ**: `assets/logo_type_white.png`（ヘッダー）、`assets/symbol_logo_color.png` / `assets/symbol_logo_white.png`（チップ演出・ファビコン）
- **配色（ロゴから抽出）**: チップ黒 `#383434` / ロゴ白 `#f8f8f8` / ハート赤 `#e43810` を基調に、レアリティはこの3色の明度・彩度で表現
- **書体**: ロゴタイプに合わせたローマン体（Cinzel）+ 和文ゴシック

## ライセンス

© 2026 YORIMICHI. All rights reserved.
